// Tiny cookie helpers (no dependency).
const brand = require('../brand');

const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // seconds

const parse = header => {
  const cookies = {};
  if (typeof header !== 'string' || !header) {
    return cookies;
  }
  header.split(';').forEach(part => {
    const index = part.indexOf('=');
    if (index === -1) {
      return;
    }
    const name = part.slice(0, index).trim();
    let value = part.slice(index + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    if (name && typeof cookies[name] === 'undefined') {
      try {
        cookies[name] = decodeURIComponent(value);
      }
      catch(e) {
        cookies[name] = value;
      }
    }
  });
  return cookies;
};

const getSessionToken = req => {
  const cookies = parse(req.headers && req.headers.cookie);
  const token = cookies[brand.cookieName];
  return typeof token === 'string' && /^[A-Za-z0-9_-]{20,100}$/.test(token) ? token : null;
};

const isSecure = req => {
  return req.secure === true || req.protocol === 'https';
};

// The cookie is scoped to the mount path (`/admin`), so it is never sent to the host app
const cookiePath = mount => {
  if (typeof mount !== 'string' || !mount || !/^\/[A-Za-z0-9\-._~!$&'()*+,=:@%/]*$/.test(mount)) {
    return '/';
  }
  return mount;
};

const serialize = (req, mount, value, maxAge) => {
  const parts = [
    `${brand.cookieName}=${encodeURIComponent(value)}`,
    `Path=${cookiePath(mount)}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax'
  ];
  if (isSecure(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
};

const append = (res, cookie) => {
  const current = res.getHeader('Set-Cookie');
  if (!current) {
    res.setHeader('Set-Cookie', cookie);
  }
  else {
    res.setHeader('Set-Cookie', [].concat(current, cookie));
  }
};

const setSession = (req, res, mount, token) => {
  append(res, serialize(req, mount, token, SESSION_MAX_AGE));
};

const clearSession = (req, res, mount) => {
  append(res, serialize(req, mount, '', 0));
};

module.exports = {
  parse,
  getSessionToken,
  setSession,
  clearSession,
  SESSION_MAX_AGE
};
