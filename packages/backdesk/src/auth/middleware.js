const license = require('../license');
const { asyncHandler } = require('../utils');

module.exports = ({ conf, auth, state }) => {
  // Every non-GET /api request must carry `X-Requested-With: XMLHttpRequest`: a cross-site
  // form or a simple cross-origin fetch cannot set a custom header.
  const csrf = (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }
    if (String(req.headers['x-requested-with'] || '').toLowerCase() !== 'xmlhttprequest') {
      return res.status(403).json({ code: 'csrf', message: 'Missing X-Requested-With header' });
    }
    next();
  };

  // IP restriction (`authorizedIps` option, Pro): exact addresses or IPv4 ranges ("203.0.113.0/24").
  // Checked before anything else, on the API and on the MCP endpoint.

  // "::ffff:203.0.113.10" is the IPv4 address 203.0.113.10 seen through an IPv6 socket
  const normalizeIp = ip => String(ip || '').trim().toLowerCase().replace(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/, '$1');

  // -> 32-bit number, or null when `ip` is not an IPv4 address
  const ipv4ToNumber = ip => {
    const parts = ip.split('.');
    if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) {
      return null;
    }
    return parts.reduce((sum, part) => (sum * 256) + Number(part), 0);
  };

  const matchesRule = (ip, rule) => {
    const [range, bits] = rule.split('/');
    if (typeof bits === 'undefined') {
      return ip === normalizeIp(rule);
    }
    const address = ipv4ToNumber(ip);
    const base = ipv4ToNumber(normalizeIp(range));
    const size = Number(bits);
    if (address === null || base === null || !Number.isInteger(size) || size < 0 || size > 32) {
      return false;
    }
    const blockSize = 2 ** (32 - size);
    return Math.floor(address / blockSize) === Math.floor(base / blockSize);
  };

  const isAllowedIp = ip => {
    const address = normalizeIp(ip);
    return !!address && conf.authorizedIps.some(rule => matchesRule(address, rule));
  };

  const isAuthorizedIP = asyncHandler(async (req, res, next) => {
    if (!Array.isArray(conf.authorizedIps) || !conf.authorizedIps.length) {
      return next();
    }
    // Without the license nobody comes in: ignoring the option would open an admin panel that
    // its developer believes restricted
    const current = await state.getLicense();
    if (!license.hasFeature(current, 'ip_restriction')) {
      return res.status(402).json(license.gateBody('ip_restriction'));
    }
    if (!isAllowedIp(req.ip)) {
      return res.status(403).json({ code: 'not_authorized_ip', message: 'Your IP address is not allowed' });
    }
    next();
  });

  // -> { user, role, session? } | { user: null, gate? }
  const resolveUser = async (req, res) => {
    if (auth.mode === 'custom') {
      return auth.resolveCustomUser(req);
    }
    if (auth.mode === 'static') {
      return auth.resolveStaticUser(req, res);
    }
    // Neither `users` nor `auth`: nobody can come in
    return { user: null };
  };

  // Sets req.bd = { user, role, role_key, perms, session } or answers 401
  const requireSession = asyncHandler(async (req, res, next) => {
    const resolved = await resolveUser(req, res);
    if (!resolved.user) {
      if (resolved.gate) {
        return res.status(402).json(resolved.gate);
      }
      return res.status(401).json({ code: 'not_authenticated', message: 'Not authenticated' });
    }
    req.bd = auth.buildContext(resolved.user, resolved.role);
    req.bd.session = resolved.session || null;
    next();
  });

  const notAuthorized = res => res.status(403).json({ code: 'not_authorized', message: 'Not authorized' });

  const requireAdmin = (req, res, next) => {
    if (!req.bd || !req.bd.perms.is_admin) {
      return notAuthorized(res);
    }
    next();
  };

  const requireSection = section => (req, res, next) => {
    if (!req.bd || !req.bd.perms.hasSection(section)) {
      return notAuthorized(res);
    }
    next();
  };

  // 402 { code: 'license_required', feature } without the Pro license
  const requireFeature = feature => asyncHandler(async (req, res, next) => {
    const current = await state.getLicense();
    if (!license.hasFeature(current, feature)) {
      return res.status(402).json(license.gateBody(feature));
    }
    next();
  });

  return {
    csrf,
    isAuthorizedIP,
    resolveUser,
    requireSession,
    requireAdmin,
    requireSection,
    requireFeature,
    notAuthorized
  };
};
