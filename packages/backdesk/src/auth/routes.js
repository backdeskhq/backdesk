// /api/auth/* (no session required)
const express = require('express');
const brand = require('../brand');
const license = require('../license');
const { asyncHandler, str, rawStr } = require('../utils');

module.exports = ({ conf, store, state, auth, middleware }) => {
  const router = express.Router();
  const sso = require('./sso')({ conf, store, auth });

  // Single sign-on is a Pro feature: without the license its buttons are not shown
  const ssoEnabled = async () => auth.mode === 'static' && auth.hasSso && license.hasFeature(await state.getLicense(), 'sso');

  // The sign-in form only exists with the `users` option
  const staticOnly = (req, res, next) => {
    if (auth.mode === 'custom') {
      return res.status(400).json({ code: 'external_auth', message: 'Authentication is handled by the host application' });
    }
    if (auth.mode !== 'static') {
      return res.status(400).json({ code: 'not_configured', message: 'No user is configured: set the "users" or the "auth" option' });
    }
    next();
  };

  const tooManyAttempts = res => {
    return res.status(429).json({ code: 'too_many_attempts', message: 'Too many attempts, please retry in 15 minutes' });
  };

  router.get('/status', asyncHandler(async (req, res) => {
    const resolved = await middleware.resolveUser(req, res).catch(() => ({ user: null }));
    const app = await state.getApp();
    res.json({
      configured: auth.mode !== null,
      authenticated: !!resolved.user,
      external_auth: auth.mode === 'custom',
      // Your own login: where its sign-in page and its sign-out are ("{url}" = the page to come back to)
      login_url: conf.loginUrl,
      logout_url: conf.logoutUrl,
      // Which sign-in forms to show. Never per email: that would tell who has an account.
      methods: {
        password: auth.mode === 'static' && auth.methods.password,
        email_code: auth.mode === 'static' && auth.methods.email_code
      },
      // Single sign-on buttons: [{ id, name }]
      sso: (await ssoEnabled()) ? sso.list() : [],
      // 'roles' when the visitor is known but their custom role needs the Pro license
      license_required: !resolved.user && resolved.gate ? resolved.gate.feature : null,
      app: { name: app.name, thumbnail: app.thumbnail },
      // Language of the sign-in page: the `locale` option, or null to follow the browser
      locale: conf.locale
    });
  }));

  // { email, password } or { email, code }
  router.post('/login', staticOnly, asyncHandler(async (req, res) => {
    const body = req.body || {};
    const email = auth.normalizeEmail(body.email);
    const password = rawStr(body.password, 1000);
    const code = str(body.code, 20);

    if (!email || (!password && !code)) {
      return res.status(400).json({ code: 'invalid_request', message: 'Email and password are required' });
    }

    // 5 failures from one IP, 20 from all of them: see auth.attempts
    const tries = auth.attempts('login', email, req);
    if (await tries.isBlocked()) {
      return tooManyAttempts(res);
    }

    const configured = auth.configUser(email);
    let valid = false;
    if (password) {
      valid = await auth.checkPassword(configured, password);
    }
    else {
      // Looked up for every email (codes only exist for the users with `emailCode`), so that
      // the response time does not tell who may receive one
      valid = await auth.consumeLoginCode(email, code);
    }

    if (!configured || !valid) {
      await tries.fail();
      return res.status(401).json({
        code: 'invalid_credentials',
        message: password ? 'Wrong email or password' : 'Wrong or expired code'
      });
    }

    // A role of the `roles` option needs the Pro license
    const gate = await auth.roleGate(configured.role);
    if (gate) {
      return res.status(402).json(gate);
    }

    await tries.clear();
    auth.purgeExpiredSessions().catch(() => {});
    auth.purgeBruteforce().catch(() => {});
    auth.purgeLoginCodes().catch(() => {});

    const user = await auth.ensureUser(configured);
    await auth.createSession(req, res, user, configured);
    res.json({ user: auth.publicUser(user) });
  }));

  // Emails a sign-in code. Always 200: never tells whether the email may receive one.
  router.post('/code', staticOnly, asyncHandler(async (req, res) => {
    const email = auth.normalizeEmail((req.body || {}).email);
    if (!email) {
      return res.status(400).json({ code: 'invalid_request', message: 'An email is required' });
    }

    const attemptsRef = auth.bruteforceRef('code', email, req);
    if (await auth.isBlocked(attemptsRef)) {
      return tooManyAttempts(res);
    }
    await auth.recordFailure(attemptsRef);

    // Not awaited: neither the answer nor its timing tells whether a code was sent
    auth.requestLoginCode(email).catch(e => {
      console.warn(`${brand.logPrefix} The sign-in code could not be sent:`, e && e.message);
    });
    res.json({});
  }));

  // Single sign-on: two page loads of the browser, to the provider and back --------------

  // Errors go back to the login page, with a code it knows how to explain
  const backToLogin = (req, res, code) => {
    res.redirect(`${req.bdMount || ''}/login?sso_error=${encodeURIComponent(code)}`);
  };

  const ssoProvider = async (req, res) => {
    if (!(await ssoEnabled())) {
      backToLogin(req, res, auth.hasSso ? 'license_required' : 'not_configured');
      return null;
    }
    const provider = sso.getProvider(req.params.provider);
    if (!provider) {
      backToLogin(req, res, 'not_configured');
      return null;
    }
    return provider;
  };

  const ssoFailure = (req, res, e) => {
    if (!(e instanceof sso.SsoError)) {
      throw e;
    }
    console.warn(`${brand.logPrefix} Single sign-on (${req.params.provider}) failed: ${e.message}`);
    backToLogin(req, res, e.code);
  };

  router.get('/sso/:provider/start', asyncHandler(async (req, res) => {
    const provider = await ssoProvider(req, res);
    if (!provider) {
      return;
    }
    try {
      res.redirect(await sso.start(req, res, provider));
    }
    catch(e) {
      ssoFailure(req, res, e);
    }
  }));

  router.get('/sso/:provider/callback', asyncHandler(async (req, res) => {
    const provider = await ssoProvider(req, res);
    if (!provider) {
      return;
    }
    let result;
    try {
      result = await sso.finish(req, res, provider);
    }
    catch(e) {
      return ssoFailure(req, res, e);
    }
    // The provider said who it is; the `users` option and the license say whether they come in
    if (await auth.roleGate(result.configured.role)) {
      return backToLogin(req, res, 'license_required');
    }
    // The name: the one of the `users` option, else the one the provider knows
    const user = await auth.ensureUser({
      email: result.configured.email,
      firstname: result.configured.firstname || result.identity.firstname,
      lastname: result.configured.lastname || result.identity.lastname
    });
    await auth.createSession(req, res, user, result.configured);
    res.redirect(`${req.bdMount || ''}${result.next}`);
  }));

  router.post('/logout', asyncHandler(async (req, res) => {
    await auth.destroySession(req, res);
    res.json({});
  }));

  return router;
};
