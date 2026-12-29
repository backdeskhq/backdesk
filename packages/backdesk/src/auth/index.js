// Users (profile rows), sessions, login codes, brute force protection.
//
// Who may sign in and with which role comes from the configuration (src/auth/config.js):
//   static : the `users` option, with a password and / or a code sent by email
//   custom : the `auth` option, the host app says who the visitor is at every request
// The `user` rows of the store only hold the profile (name, picture) that the feed, the
// dashboards and the audit trail point to. They are created on their own.
const crypto = require('crypto');
const passwords = require('./passwords');
const cookies = require('./cookies');
const authConfig = require('./config');
const perms = require('../app/perms');
const license = require('../license');
const brand = require('../brand');
const locales = require('../locales');
const { randomToken, sha256, hmac, safeEqual, nowIso, str, isEmail, isImageSource } = require('../utils');

const SESSION_TTL = cookies.SESSION_MAX_AGE * 1000;
const SESSION_REFRESH_AFTER = 24 * 60 * 60 * 1000;
const LOGIN_CODE_TTL = 10 * 60 * 1000;
const LOGIN_CODE_MAX_ATTEMPTS = 5;
// Codes sent to one email per 15 minutes, whatever the IP
const LOGIN_CODE_MAX_PER_EMAIL = 10;
const BRUTEFORCE_MAX = 5;
// Failed attempts on one email from every IP together: changing address does not give more tries
const BRUTEFORCE_MAX_PER_EMAIL = 20;
const BRUTEFORCE_WINDOW = 15 * 60 * 1000;
const MAX_THUMBNAIL_LENGTH = 100 * 1024;
const LAST_SEEN_REFRESH_AFTER = 24 * 60 * 60 * 1000;

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

module.exports = ({ conf, store, state }) => {
  const mode = conf.mode;

  // Users ----------------------------------------------------------------------------

  const normalizeEmail = authConfig.normalizeEmail;

  const findUserByEmail = email => {
    const ref = normalizeEmail(email);
    if (!ref) {
      return Promise.resolve(null);
    }
    return store.findOne('user', { ref });
  };

  const getUser = id => store.get('user', String(id || ''));

  // Every profile row, the people who lost their access included (the feed still names them)
  const listUsers = () => store.find('user', {});

  // What the browser may know about a user
  const publicUser = user => ({
    _id: user._id,
    email: user.email,
    firstname: user.firstname || '',
    lastname: user.lastname || '',
    thumbnail: user.thumbnail || null
  });

  // The entry of the `users` option
  const configUser = email => {
    const ref = normalizeEmail(email);
    return conf.users.find(user => user.email === ref) || null;
  };

  const defaultFirstname = email => {
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return local ? local.charAt(0).toUpperCase() + local.slice(1) : '';
  };

  // The profile row of an identity { email, firstname?, lastname? }, created when missing.
  // A name given by the configuration (or the host app) wins over the stored one.
  const ensureUser = async (identity, extra = {}) => {
    const email = normalizeEmail(identity.email);
    let user = await findUserByEmail(email);
    if (!user) {
      const data = {
        email,
        firstname: typeof identity.firstname === 'string' && identity.firstname ? identity.firstname : defaultFirstname(email),
        lastname: typeof identity.lastname === 'string' ? identity.lastname : '',
        thumbnail: null,
        ...extra
      };
      try {
        return await store.insert('user', data, { ref: email, id: authConfig.userIdOf(email) });
      }
      catch(e) {
        // Created by another request in the meantime
        user = await findUserByEmail(email);
        if (!user) {
          throw e;
        }
      }
    }
    const patch = {};
    if (typeof identity.firstname === 'string' && identity.firstname && identity.firstname !== user.firstname) {
      patch.firstname = identity.firstname;
    }
    if (typeof identity.lastname === 'string' && identity.lastname && identity.lastname !== user.lastname) {
      patch.lastname = identity.lastname;
    }
    Object.keys(extra).forEach(key => {
      if (user[key] !== extra[key]) {
        patch[key] = extra[key];
      }
    });
    if (Object.keys(patch).length) {
      user = await store.update('user', user._id, patch);
    }
    return user;
  };

  // Static mode, at boot: every configured user has a profile (mentions, users page)
  const syncConfigUsers = async () => {
    for (const user of conf.users) {
      await ensureUser(user);
    }
  };

  // License gate ---------------------------------------------------------------------

  // A role of the `roles` option needs the Pro license. -> a 402 body, or null
  const roleGate = async role => {
    if (authConfig.BUILT_IN_ROLES.includes(role)) {
      return null;
    }
    const current = await state.getLicense();
    return license.hasFeature(current, 'roles') ? null : license.gateBody('roles');
  };

  // `data:image/...` (resized in the browser) or an https URL, 100 KB at most.
  // -> { ok, value }
  const checkThumbnail = value => {
    if (value === null || value === '' || typeof value === 'undefined') {
      return { ok: true, value: null };
    }
    return isImageSource(value, MAX_THUMBNAIL_LENGTH) ? { ok: true, value } : { ok: false };
  };

  // Sessions -------------------------------------------------------------------------

  // Changes with the password of the configuration: a rotated password closes the sessions
  const credentialsFingerprint = async configured => {
    const secret = await state.getSecret();
    return hmac(secret, `session|${configured.email}|${configured.password ? configured.password.value : ''}`).slice(0, 16);
  };

  const createSession = async (req, res, user, configured) => {
    const token = randomToken(32);
    await store.insert('session', {
      user_id: user._id,
      credentials: await credentialsFingerprint(configured),
      expires_at: new Date(Date.now() + SESSION_TTL).toISOString(),
      refreshed_at: nowIso()
    }, { ref: sha256(token) });
    cookies.setSession(req, res, req.bdMount, token);
  };

  // -> { user, configured, session } | null. Slides the expiration (at most one write a day).
  // The session dies as soon as the user leaves the `users` option or their password changes.
  const loadSession = async (req, res) => {
    const token = cookies.getSessionToken(req);
    if (!token) {
      return null;
    }
    const session = await store.findOne('session', { ref: sha256(token) });
    if (!session) {
      return null;
    }
    if (!session.expires_at || new Date(session.expires_at).getTime() <= Date.now()) {
      await store.remove('session', session._id);
      return null;
    }
    const user = await getUser(session.user_id);
    const configured = user ? configUser(user.email) : null;
    if (!configured || session.credentials !== await credentialsFingerprint(configured)) {
      await store.remove('session', session._id);
      return null;
    }
    const refreshedAt = new Date(session.refreshed_at || 0).getTime();
    if (res && Date.now() - refreshedAt > SESSION_REFRESH_AFTER) {
      await store.update('session', session._id, {
        expires_at: new Date(Date.now() + SESSION_TTL).toISOString(),
        refreshed_at: nowIso()
      });
      cookies.setSession(req, res, req.bdMount, token);
    }
    return { user, configured, session };
  };

  const destroySession = async (req, res) => {
    const token = cookies.getSessionToken(req);
    if (token) {
      await store.removeWhere('session', { ref: sha256(token) });
    }
    cookies.clearSession(req, res, req.bdMount);
  };

  const purgeExpiredSessions = async () => {
    const old = await store.find('session', { before: new Date(Date.now() - SESSION_TTL), limit: 500 });
    for (const session of old) {
      if (!session.expires_at || new Date(session.expires_at).getTime() <= Date.now()) {
        await store.remove('session', session._id);
      }
    }
  };

  // Passwords of the `users` option ---------------------------------------------------

  const usesPasswordHashes = conf.users.some(user => user.password && user.password.type === 'hash');

  // Plain text (meant to come from an environment variable) or a `scrypt$...` hash
  const checkPassword = async (configured, password) => {
    const stored = configured && configured.password;
    if (stored && stored.type === 'hash') {
      return passwords.verify(password, stored.value);
    }
    // Same response time whether the email is known, hashed or not
    if (usesPasswordHashes) {
      await passwords.verifyDummy(password);
    }
    if (!stored) {
      safeEqual(password, randomToken(16));
      return false;
    }
    return safeEqual(password, stored.value);
  };

  // Login codes sent by email (users with `emailCode: true`) ---------------------------

  const hasMailer = typeof conf.mailer === 'function';

  // The sign-in forms the UI shows
  const methods = {
    password: conf.users.some(user => !!user.password),
    email_code: hasMailer && conf.users.some(user => user.emailCode === true)
  };

  // Single sign-on providers of the `sso` option (Pro): any user of the list may use them
  const hasSso = conf.sso.length > 0;

  const canUseEmailCode = configured => !!configured && configured.emailCode === true && hasMailer;

  const loginCodeHash = async (email, code) => hmac(await state.getSecret(), `login_code|${email}|${code}`);

  // 6 digits, valid 10 minutes, one at a time per email. Only its HMAC is stored.
  const createLoginCode = async email => {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const ref = sha256(`login_code|${email}`);
    await store.removeWhere('login_code', { ref });
    await store.insert('login_code', {
      hash: await loginCodeHash(email, code),
      attempts: 0,
      expires_at: new Date(Date.now() + LOGIN_CODE_TTL).toISOString()
    }, { ref });
    return code;
  };

  // Single use, 5 attempts. -> true when `code` is the one that was sent
  const consumeLoginCode = async (email, code) => {
    const value = str(code, 20).replace(/\s+/g, '');
    const doc = await store.findOne('login_code', { ref: sha256(`login_code|${email}`) });
    if (!doc) {
      return false;
    }
    if (new Date(doc.expires_at).getTime() <= Date.now() || (doc.attempts || 0) >= LOGIN_CODE_MAX_ATTEMPTS) {
      await store.remove('login_code', doc._id);
      return false;
    }
    if (!/^\d{6}$/.test(value) || !safeEqual(await loginCodeHash(email, value), doc.hash)) {
      await store.update('login_code', doc._id, { attempts: (doc.attempts || 0) + 1 });
      return false;
    }
    // The code is consumed before the session is opened
    return store.remove('login_code', doc._id);
  };

  const purgeLoginCodes = async () => {
    const old = await store.find('login_code', { before: new Date(Date.now() - LOGIN_CODE_TTL), limit: 500 });
    for (const doc of old) {
      await store.remove('login_code', doc._id);
    }
  };

  // Brute force ----------------------------------------------------------------------

  // Without `req`: a counter shared by every IP
  const bruteforceRef = (scope, identifier, req) => sha256(`${scope}|${identifier}|${req ? req.ip || '' : '*'}`);

  const getAttempts = async ref => {
    const doc = await store.findOne('bruteforce', { ref });
    if (!doc) {
      return null;
    }
    if (Date.now() - new Date(doc.first_at).getTime() > BRUTEFORCE_WINDOW) {
      await store.remove('bruteforce', doc._id);
      return null;
    }
    return doc;
  };

  const isBlocked = async (ref, max = BRUTEFORCE_MAX) => {
    const doc = await getAttempts(ref);
    return !!doc && doc.count >= max;
  };

  const recordFailure = async ref => {
    const doc = await getAttempts(ref);
    if (doc) {
      await store.update('bruteforce', doc._id, { count: (doc.count || 0) + 1 });
    }
    else {
      await store.insert('bruteforce', { count: 1, first_at: nowIso() }, { ref });
    }
  };

  const clearFailures = ref => store.removeWhere('bruteforce', { ref });

  // The failed attempts on an email (`scope`: 'login', 'confirm'): 5 from one IP, 20 from all of
  // them, in 15 minutes. The second counter is what stops someone who changes address at every try.
  const attempts = (scope, email, req) => {
    const perIp = bruteforceRef(scope, email, req);
    const everyIp = bruteforceRef(scope, email, null);
    return {
      isBlocked: async () => (await isBlocked(perIp)) || (await isBlocked(everyIp, BRUTEFORCE_MAX_PER_EMAIL)),
      fail: async () => {
        await recordFailure(perIp);
        await recordFailure(everyIp);
      },
      clear: async () => {
        await clearFailures(perIp);
        await clearFailures(everyIp);
      }
    };
  };

  const purgeBruteforce = async () => {
    const old = await store.find('bruteforce', { before: new Date(Date.now() - BRUTEFORCE_WINDOW), limit: 500 });
    for (const doc of old) {
      await store.remove('bruteforce', doc._id);
    }
  };

  // URLs & emails --------------------------------------------------------------------

  const requestUrl = req => {
    const host = req.get ? req.get('host') : req.headers && req.headers.host;
    if (!host || !/^[A-Za-z0-9.\-:[\]]+$/.test(host)) {
      return null;
    }
    return `${req.protocol || 'http'}://${host}${req.bdMount || ''}`;
  };

  // `trusted` = the request comes from a signed-in admin:
  // its Host header can be used. Otherwise only a configured / learned URL is used.
  const getPublicUrl = async (req, { trusted = false } = {}) => {
    if (conf.publicUrl) {
      return conf.publicUrl;
    }
    if (trusted) {
      return requestUrl(req);
    }
    return state.getLearnedPublicUrl();
  };

  const learnPublicUrl = req => state.learnPublicUrl(requestUrl(req)).catch(() => {});

  // -> true when the email was handed to the mailer
  const sendMail = async message => {
    if (typeof conf.mailer !== 'function') {
      return false;
    }
    try {
      await conf.mailer(message);
      return true;
    }
    catch(e) {
      console.warn(`${brand.logPrefix} The mailer failed:`, e && e.message);
      return false;
    }
  };

  // Written in the language of the account, else in the one of the `locale` option, else in English
  const buildLoginCodeMail = async (to, code) => {
    const app = await state.getApp();
    const appName = app.name || brand.name;
    const user = await findUserByEmail(to);
    const locale = (user && locales.isLocale(user.locale) ? user.locale : null) || conf.locale || 'en';
    const intro = locales.mailText(locale, 'login_code_intro', { app: appName });
    const outro = locales.mailText(locale, 'login_code_outro');
    return {
      type: 'login_code',
      to,
      locale,
      subject: locales.mailText(locale, 'login_code_subject', { code, app: appName }),
      code,
      text: `${intro}\n\n${code}\n\n${outro}\n`,
      html: `<p>${escapeHtml(intro)}</p><p style="font-size:24px;letter-spacing:4px"><strong>${escapeHtml(code)}</strong></p><p>${escapeHtml(outro)}</p>`
    };
  };

  // Answers the same way whether the email may receive a code or not
  const requestLoginCode = async email => {
    const configured = configUser(email);
    if (!canUseEmailCode(configured)) {
      return;
    }
    const perEmail = bruteforceRef('code_sent', configured.email, null);
    if (await isBlocked(perEmail, LOGIN_CODE_MAX_PER_EMAIL)) {
      return;
    }
    await recordFailure(perEmail);
    const code = await createLoginCode(configured.email);
    // Not awaited: the response time must not tell whether an email was sent
    buildLoginCodeMail(configured.email, code).then(sendMail).catch(() => {});
  };

  // Confirming who is there ------------------------------------------------------------

  // Before a sensitive step (revealing a masked value), the person signed in proves again who they
  // are. -> 'password', 'code' (a sign-in code sent by email, asked with POST /auth/code), or null
  // when there is nothing to ask: your own login (`auth` option) or an account that only signs in
  // with SSO.
  const confirmationMethod = user => {
    const configured = mode === 'static' && user ? configUser(user.email) : null;
    if (!configured) {
      return null;
    }
    if (configured.password) {
      return 'password';
    }
    return canUseEmailCode(configured) ? 'code' : null;
  };

  // -> { ok: true } or { ok: false, code: 'confirmation_unavailable' | 'too_many_attempts' | 'invalid_confirmation' }
  // Wrong answers are counted like failed sign-ins (see `attempts`): whoever holds a stolen session
  // must not get to guess the password, from one address or from many.
  const confirmIdentity = async (req, { password, code } = {}) => {
    const user = req.bd && req.bd.user;
    const method = confirmationMethod(user);
    if (!method) {
      return { ok: false, code: 'confirmation_unavailable' };
    }
    const configured = configUser(user.email);
    const tries = attempts('confirm', configured.email, req);
    if (await tries.isBlocked()) {
      return { ok: false, code: 'too_many_attempts' };
    }
    const valid = method === 'password'
      ? typeof password === 'string' && !!password && await checkPassword(configured, password.slice(0, 1000))
      : await consumeLoginCode(configured.email, code);
    if (!valid) {
      await tries.fail();
      return { ok: false, code: 'invalid_confirmation' };
    }
    await tries.clear();
    return { ok: true };
  };

  // Request context ------------------------------------------------------------------

  // Builds `req.bd` from a profile row and a role ('admin', 'member' or a key of `roles`)
  const buildContext = (user, roleKey) => {
    const builtIn = authConfig.BUILT_IN_ROLES.includes(roleKey);
    const customRole = builtIn ? null : conf.roles.get(roleKey) || null;
    const computed = perms.compute({
      role: roleKey === 'admin' ? 'admin' : 'member',
      customRole,
      // Fail closed: a role that is not declared gives no access at all
      missingRole: !builtIn && !customRole,
      models: conf.models
    });
    return {
      user,
      role: computed.role,
      role_key: roleKey,
      perms: computed
    };
  };

  // Static mode: -> { user, role, session } | { user: null, gate? }
  const resolveStaticUser = async (req, res) => {
    const loaded = await loadSession(req, res);
    if (!loaded) {
      return { user: null };
    }
    const gate = await roleGate(loaded.configured.role);
    if (gate) {
      return { user: null, gate };
    }
    return { user: loaded.user, role: loaded.configured.role, session: loaded.session };
  };

  const warned = new Set();
  const warnOnce = message => {
    if (!warned.has(message) && warned.size < 100) {
      warned.add(message);
      console.warn(`${brand.logPrefix} ${message}`);
    }
  };

  // Custom mode: the host app says who the visitor is and what they may do, at every
  // request. No email or no known role = no access. -> { user, role } | { user: null, gate? }
  const resolveCustomUser = async req => {
    let identity = null;
    try {
      identity = await conf.auth(req);
    }
    catch(e) {
      console.warn(`${brand.logPrefix} The "auth" function failed:`, e && e.message);
      return { user: null };
    }
    if (!identity) {
      return { user: null };
    }
    const email = normalizeEmail(identity.email);
    if (!isEmail(email)) {
      warnOnce('The "auth" function returned a user without a valid "email": access refused');
      return { user: null };
    }
    if (!authConfig.isKnownRole(identity.role, conf.roles)) {
      warnOnce(`The "auth" function returned ${typeof identity.role === 'string' ? `the unknown role "${str(identity.role, 60)}"` : 'no "role"'}: access refused (roles: ${authConfig.describeRoles(conf.roles)})`);
      return { user: null };
    }

    const gate = await roleGate(identity.role);
    if (gate) {
      return { user: null, gate };
    }

    const existing = await findUserByEmail(email);
    const extra = { role: identity.role };
    if (!existing || !existing.last_seen_at || Date.now() - new Date(existing.last_seen_at).getTime() > LAST_SEEN_REFRESH_AFTER) {
      extra.last_seen_at = nowIso();
    }
    else {
      extra.last_seen_at = existing.last_seen_at;
    }
    const user = await ensureUser({
      email,
      firstname: typeof identity.firstname === 'string' ? str(identity.firstname, 100) : null,
      lastname: typeof identity.lastname === 'string' ? str(identity.lastname, 100) : null
    }, extra);
    return { user, role: identity.role };
  };

  return {
    mode,
    hasMailer,
    methods,
    hasSso,
    normalizeEmail,
    findUserByEmail,
    getUser,
    listUsers,
    publicUser,
    configUser,
    ensureUser,
    syncConfigUsers,
    roleGate,
    checkThumbnail,
    createSession,
    loadSession,
    destroySession,
    purgeExpiredSessions,
    checkPassword,
    canUseEmailCode,
    consumeLoginCode,
    requestLoginCode,
    purgeLoginCodes,
    confirmationMethod,
    confirmIdentity,
    bruteforceRef,
    attempts,
    isBlocked,
    recordFailure,
    clearFailures,
    purgeBruteforce,
    getPublicUrl,
    learnPublicUrl,
    requestUrl,
    buildContext,
    resolveStaticUser,
    resolveCustomUser
  };
};
