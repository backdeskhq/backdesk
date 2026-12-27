// Single sign-on (Pro): Google, Microsoft, Okta, any OpenID Connect provider, and GitHub.
//
// The provider only proves who the visitor is. Who may come in and with which role still comes
// from the `users` option: the email the provider vouches for must be in that list.
//
//   sso: {
//     google:    { clientId, clientSecret, hostedDomain? },
//     microsoft: { clientId, clientSecret, tenant },
//     okta:      { clientId, clientSecret, domain },
//     oidc:      { issuer, clientId, clientSecret, name? },     // Auth0, Keycloak, …
//     github:    { clientId, clientSecret }
//   }
//
// OpenID Connect providers: authorization code flow with PKCE, `state` bound to the browser by a
// cookie, `nonce`, and an ID token whose signature, issuer, audience and expiry are checked.
// GitHub is plain OAuth 2: the verified emails of the account are read from its API.
const crypto = require('crypto');
const brand = require('../brand');
const cookies = require('./cookies');
const { randomToken, sha256, str, isPlainObject, isEmail } = require('../utils');

const STATE_TTL = 10 * 60 * 1000;
const DISCOVERY_TTL = 60 * 60 * 1000;
const HTTP_TIMEOUT = 10000;
const STATE_COOKIE = `${brand.cookieName}_sso`;
const ALGORITHMS = {
  RS256: { name: 'RSA-SHA256' },
  RS384: { name: 'RSA-SHA384' },
  RS512: { name: 'RSA-SHA512' },
  ES256: { name: 'sha256', dsaEncoding: 'ieee-p1363' },
  ES384: { name: 'sha384', dsaEncoding: 'ieee-p1363' }
};

class SsoError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

// Configuration ------------------------------------------------------------------------

// https only, except a provider on this machine (development, tests)
const isAllowedUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  }
  catch(e) {
    return false;
  }
};

const withoutSlash = value => String(value).replace(/\/+$/, '');

// -> [{ id, name, type: 'oidc' | 'github', issuer?, clientId, clientSecret, … }]
// Never throws: a provider that is not complete (a missing environment variable) is reported
// and left out, the others keep working.
const normalize = (input, warn) => {
  const providers = [];
  if (typeof input === 'undefined' || input === null) {
    return providers;
  }
  if (!isPlainObject(input)) {
    warn('the "sso" option must be an object { google, microsoft, okta, oidc, github }, ignored');
    return providers;
  }

  Object.keys(input).forEach(id => {
    const config = input[id];
    if (config === null || typeof config === 'undefined' || config === false) {
      return;
    }
    if (!isPlainObject(config)) {
      warn(`sso.${id} must be an object { clientId, clientSecret, … }, ignored`);
      return;
    }
    const clientId = str(config.clientId, 500);
    const clientSecret = typeof config.clientSecret === 'string' ? config.clientSecret : '';
    if (!clientId || !clientSecret) {
      warn(`sso.${id} needs a "clientId" and a "clientSecret", ignored`);
      return;
    }
    const base = { id, clientId, clientSecret };

    if (id === 'google') {
      providers.push({
        ...base, type: 'oidc', name: 'Google', issuer: 'https://accounts.google.com',
        // Only the accounts of this Google Workspace domain
        hostedDomain: str(config.hostedDomain, 200).toLowerCase() || null
      });
    }
    else if (id === 'microsoft') {
      const tenant = str(config.tenant, 200);
      // "common" and the like accept any Microsoft account, whose email is not verified
      if (!tenant || ['common', 'organizations', 'consumers'].includes(tenant.toLowerCase())) {
        warn('sso.microsoft needs the "tenant" of your organization (its id or its domain), ignored');
        return;
      }
      providers.push({
        ...base, type: 'oidc', name: 'Microsoft', issuer: `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/v2.0`,
        // A single tenant: its administrators own the email addresses of the accounts
        trustEmail: true
      });
    }
    else if (id === 'okta') {
      const domain = str(config.domain, 200).replace(/^https?:\/\//, '').replace(/\/+$/, '');
      if (!domain) {
        warn('sso.okta needs your Okta "domain" (acme.okta.com), ignored');
        return;
      }
      providers.push({ ...base, type: 'oidc', name: 'Okta', issuer: `https://${domain}` });
    }
    else if (id === 'github') {
      providers.push({ ...base, type: 'github', name: 'GitHub' });
    }
    else if (id === 'oidc') {
      const issuer = withoutSlash(str(config.issuer, 500));
      if (!issuer || !isAllowedUrl(issuer)) {
        warn('sso.oidc needs an "issuer" (the https URL of your identity provider), ignored');
        return;
      }
      providers.push({ ...base, type: 'oidc', name: str(config.name, 40) || 'SSO', issuer, trustEmail: config.trustEmail === true });
    }
    else {
      warn(`sso.${id}: unknown provider (google, microsoft, okta, oidc, github), ignored`);
    }
  });

  return providers;
};

// HTTP ---------------------------------------------------------------------------------

const request = async (url, options = {}) => {
  if (!isAllowedUrl(url)) {
    throw new SsoError('provider_error', 'The identity provider gave an address that is not https');
  }
  let response;
  try {
    response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(HTTP_TIMEOUT) });
  }
  catch(e) {
    throw new SsoError('provider_error', 'The identity provider could not be reached');
  }
  let body = null;
  try {
    body = await response.json();
  }
  catch(e) {
    body = null;
  }
  if (!response.ok || (!isPlainObject(body) && !Array.isArray(body))) {
    throw new SsoError('provider_error', `The identity provider answered ${response.status}`);
  }
  return body;
};

const base64url = buffer => Buffer.from(buffer).toString('base64url');

module.exports = ({ conf, store, auth }) => {
  const providers = conf.sso;

  const getProvider = id => providers.find(provider => provider.id === id) || null;

  // What the login page shows
  const list = () => providers.map(provider => ({ id: provider.id, name: provider.name }));

  // Where the provider sends the visitor back: registered there, so a forged Host header only
  // makes the provider refuse the request
  const callbackUrl = (req, provider) => {
    const base = conf.publicUrl || auth.requestUrl(req);
    if (!base) {
      throw new SsoError('configuration', 'Set the "publicUrl" option to use single sign-on');
    }
    return `${base}/api/auth/sso/${provider.id}/callback`;
  };

  // OpenID Connect discovery and keys --------------------------------------------------

  const discoveries = new Map();

  const discover = async provider => {
    const cached = discoveries.get(provider.id);
    if (cached && Date.now() - cached.at < DISCOVERY_TTL) {
      return cached.value;
    }
    const document = await request(`${provider.issuer}/.well-known/openid-configuration`);
    const value = {
      issuer: str(document.issuer, 500),
      authorization_endpoint: str(document.authorization_endpoint, 1000),
      token_endpoint: str(document.token_endpoint, 1000),
      jwks_uri: str(document.jwks_uri, 1000)
    };
    if (!value.issuer || !isAllowedUrl(value.authorization_endpoint) || !isAllowedUrl(value.token_endpoint) || !isAllowedUrl(value.jwks_uri)) {
      throw new SsoError('provider_error', 'The identity provider has an incomplete configuration');
    }
    discoveries.set(provider.id, { at: Date.now(), value });
    return value;
  };

  const keySets = new Map();

  // The key that signed a token. Providers rotate their keys: an unknown key id reloads them once.
  const findKey = async (provider, jwksUri, kid) => {
    const pick = keys => keys.find(key => isPlainObject(key) && (!kid || key.kid === kid) && key.use !== 'enc') || null;
    const cached = keySets.get(provider.id);
    if (cached && Date.now() - cached.at < DISCOVERY_TTL) {
      const known = pick(cached.keys);
      if (known) {
        return known;
      }
    }
    const document = await request(jwksUri);
    const keys = Array.isArray(document.keys) ? document.keys : [];
    keySets.set(provider.id, { at: Date.now(), keys });
    return pick(keys);
  };

  // -> the claims of an ID token whose signature, issuer, audience, expiry and nonce are right
  const verifyIdToken = async (provider, discovery, idToken, nonce) => {
    const parts = typeof idToken === 'string' ? idToken.split('.') : [];
    if (parts.length !== 3) {
      throw new SsoError('invalid_token', 'The identity provider did not return an ID token');
    }
    let header;
    let claims;
    try {
      header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
      claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    }
    catch(e) {
      throw new SsoError('invalid_token', 'The ID token cannot be read');
    }
    // Asymmetric signatures only: never "none", never a shared secret
    const algorithm = isPlainObject(header) && Object.prototype.hasOwnProperty.call(ALGORITHMS, header.alg) ? ALGORITHMS[header.alg] : null;
    if (!algorithm || !isPlainObject(claims)) {
      throw new SsoError('invalid_token', 'The ID token is signed with an algorithm that is not accepted');
    }

    const jwk = await findKey(provider, discovery.jwks_uri, typeof header.kid === 'string' ? header.kid : null);
    if (!jwk) {
      throw new SsoError('invalid_token', 'The key that signed the ID token is unknown');
    }
    let valid = false;
    try {
      const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
      const key = algorithm.dsaEncoding ? { key: publicKey, dsaEncoding: algorithm.dsaEncoding } : publicKey;
      valid = crypto.verify(algorithm.name, Buffer.from(`${parts[0]}.${parts[1]}`), key, Buffer.from(parts[2], 'base64url'));
    }
    catch(e) {
      valid = false;
    }
    if (!valid) {
      throw new SsoError('invalid_token', 'The signature of the ID token is not valid');
    }

    const now = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== discovery.issuer) {
      throw new SsoError('invalid_token', 'The ID token comes from another issuer');
    }
    if (!audiences.includes(provider.clientId) || (audiences.length > 1 && claims.azp !== provider.clientId)) {
      throw new SsoError('invalid_token', 'The ID token was issued for another application');
    }
    if (typeof claims.exp !== 'number' || claims.exp < now - 60) {
      throw new SsoError('invalid_token', 'The ID token has expired');
    }
    if (typeof claims.iat === 'number' && claims.iat > now + 300) {
      throw new SsoError('invalid_token', 'The ID token is dated in the future');
    }
    if (!nonce || claims.nonce !== nonce) {
      throw new SsoError('invalid_token', 'The ID token does not belong to this sign-in');
    }
    return claims;
  };

  // State of a sign-in in progress -----------------------------------------------------

  const stateCookie = (req, value, maxAge) => {
    const parts = [
      `${STATE_COOKIE}=${encodeURIComponent(value)}`,
      `Path=${req.bdMount || '/'}`,
      `Max-Age=${maxAge}`,
      'HttpOnly',
      'SameSite=Lax'
    ];
    if (req.secure === true || req.protocol === 'https') {
      parts.push('Secure');
    }
    return parts.join('; ');
  };

  const appendCookie = (res, cookie) => {
    const current = res.getHeader('Set-Cookie');
    res.setHeader('Set-Cookie', current ? [].concat(current, cookie) : cookie);
  };

  // A page of the app, relative to its mount path (never another site)
  const safeNext = value => {
    const next = str(value, 500);
    return /^\/(?![/\\])[^\s\\]*$/.test(next) ? next : '/';
  };

  // -> the URL of the provider the browser is sent to
  const start = async (req, res, provider) => {
    const stateValue = randomToken(32);
    const nonce = randomToken(24);
    const verifier = randomToken(48);
    const redirectUri = callbackUrl(req, provider);

    // Expired sign-ins that were never finished
    const old = await store.find('sso_state', { before: new Date(Date.now() - STATE_TTL), limit: 200 });
    for (const doc of old) {
      await store.remove('sso_state', doc._id);
    }
    await store.insert('sso_state', {
      provider: provider.id,
      nonce,
      verifier,
      redirect_uri: redirectUri,
      next: safeNext(req.query && req.query.next),
      expires_at: new Date(Date.now() + STATE_TTL).toISOString()
    }, { ref: sha256(stateValue) });
    // The same browser must come back: a link forged by someone else has no such cookie
    appendCookie(res, stateCookie(req, stateValue, STATE_TTL / 1000));

    if (provider.type === 'github') {
      const url = new URL('https://github.com/login/oauth/authorize');
      url.searchParams.set('client_id', provider.clientId);
      url.searchParams.set('redirect_uri', redirectUri);
      url.searchParams.set('scope', 'user:email');
      url.searchParams.set('state', stateValue);
      return url.toString();
    }

    const discovery = await discover(provider);
    const url = new URL(discovery.authorization_endpoint);
    url.searchParams.set('client_id', provider.clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', stateValue);
    url.searchParams.set('nonce', nonce);
    url.searchParams.set('code_challenge', base64url(crypto.createHash('sha256').update(verifier).digest()));
    url.searchParams.set('code_challenge_method', 'S256');
    if (provider.hostedDomain) {
      url.searchParams.set('hd', provider.hostedDomain);
    }
    return url.toString();
  };

  // The sign-in the browser comes back from: single use, bound to its cookie
  const consumeState = async (req, res, provider) => {
    const stateValue = str(req.query && req.query.state, 200);
    const cookieValue = cookies.parse(req.headers && req.headers.cookie)[STATE_COOKIE];
    appendCookie(res, stateCookie(req, '', 0));
    if (!stateValue || !cookieValue || cookieValue !== stateValue) {
      throw new SsoError('invalid_state', 'This sign-in was started in another browser, or has expired');
    }
    const doc = await store.findOne('sso_state', { ref: sha256(stateValue) });
    if (!doc || !(await store.remove('sso_state', doc._id))) {
      throw new SsoError('invalid_state', 'This sign-in has expired');
    }
    if (doc.provider !== provider.id || new Date(doc.expires_at).getTime() <= Date.now()) {
      throw new SsoError('invalid_state', 'This sign-in has expired');
    }
    return doc;
  };

  // Identity ---------------------------------------------------------------------------

  // -> { emails: [verified emails of the visitor], firstname, lastname }
  const identify = async (req, provider, pending) => {
    const code = str(req.query && req.query.code, 2000);
    if (!code) {
      throw new SsoError('access_denied', 'The sign-in was cancelled');
    }

    if (provider.type === 'github') {
      const token = await request('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: provider.clientId, client_secret: provider.clientSecret, code, redirect_uri: pending.redirect_uri })
      });
      if (typeof token.access_token !== 'string' || !token.access_token) {
        throw new SsoError('provider_error', 'GitHub did not return an access token');
      }
      const emails = await request('https://api.github.com/user/emails', {
        headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token.access_token}`, 'User-Agent': brand.name }
      });
      return {
        emails: (Array.isArray(emails) ? emails : [])
          .filter(entry => isPlainObject(entry) && entry.verified === true && typeof entry.email === 'string')
          // The primary email first
          .sort((a, b) => Number(b.primary === true) - Number(a.primary === true))
          .map(entry => entry.email),
        firstname: null,
        lastname: null
      };
    }

    const discovery = await discover(provider);
    const token = await request(discovery.token_endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: pending.redirect_uri,
        client_id: provider.clientId,
        client_secret: provider.clientSecret,
        code_verifier: pending.verifier
      })
    });
    const claims = await verifyIdToken(provider, discovery, token.id_token, pending.nonce);

    // The provider must vouch for the email: an address somebody typed is not an identity
    const email = typeof claims.email === 'string' ? claims.email : (provider.trustEmail && typeof claims.preferred_username === 'string' ? claims.preferred_username : '');
    if (!email) {
      throw new SsoError('no_email', 'The identity provider did not give an email address');
    }
    if (claims.email_verified !== true && provider.trustEmail !== true) {
      throw new SsoError('email_not_verified', 'The identity provider has not verified this email address');
    }
    if (provider.hostedDomain && String(claims.hd || '').toLowerCase() !== provider.hostedDomain) {
      throw new SsoError('wrong_domain', `Sign in with an account of ${provider.hostedDomain}`);
    }
    return {
      emails: [email],
      firstname: typeof claims.given_name === 'string' ? str(claims.given_name, 100) : null,
      lastname: typeof claims.family_name === 'string' ? str(claims.family_name, 100) : null
    };
  };

  // -> { configured, identity, next }: the user of the `users` option the visitor is
  const finish = async (req, res, provider) => {
    const pending = await consumeState(req, res, provider);
    if (req.query && req.query.error) {
      throw new SsoError('access_denied', 'The sign-in was cancelled');
    }
    const identity = await identify(req, provider, pending);
    const configured = identity.emails
      .map(email => auth.normalizeEmail(email))
      .filter(isEmail)
      .map(email => auth.configUser(email))
      .find(Boolean);
    if (!configured) {
      throw new SsoError('unknown_user', 'This account is not allowed to open this admin panel');
    }
    return { configured, identity, next: pending.next };
  };

  return {
    list,
    getProvider,
    start,
    finish,
    SsoError
  };
};

module.exports.normalize = normalize;
module.exports.SsoError = SsoError;
