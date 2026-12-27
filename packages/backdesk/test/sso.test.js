// Single sign-on, against a fake OpenID Connect provider that runs in this process: discovery,
// keys, token endpoint, signed ID tokens. The browser is played by the test: it follows the
// redirect to the provider, "signs in" there, and comes back with a code.
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const backdesk = require('../index');
const { XHR, OWNER, hasPrivateKey, issueLicense, createApp, request } = require('./helpers');

const Thing = mongoose.model('SsoThing', new mongoose.Schema({ name: String }));
const describeWithKey = hasPrivateKey ? describe : describe.skip;

const CLIENT_ID = 'backdesk-client';
const CLIENT_SECRET = 'backdesk-secret';

// The fake provider ---------------------------------------------------------------------

const startProvider = async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'key-1', use: 'sig', alg: 'RS256' };
  // code -> { nonce, challenge, claims, sign }
  const codes = new Map();
  const seen = { verifiers: [] };

  const app = express();
  app.use(express.urlencoded({ extended: false }));
  let issuer = '';

  app.get('/.well-known/openid-configuration', (req, res) => {
    res.json({ issuer, authorization_endpoint: `${issuer}/authorize`, token_endpoint: `${issuer}/token`, jwks_uri: `${issuer}/jwks` });
  });
  app.get('/jwks', (req, res) => res.json({ keys: [jwk] }));
  app.post('/token', (req, res) => {
    const pending = codes.get(req.body.code);
    codes.delete(req.body.code);
    const challenge = crypto.createHash('sha256').update(String(req.body.code_verifier || '')).digest('base64url');
    seen.verifiers.push(req.body.code_verifier);
    if (!pending || req.body.client_id !== CLIENT_ID || req.body.client_secret !== CLIENT_SECRET || challenge !== pending.challenge || req.body.grant_type !== 'authorization_code') {
      return res.status(400).json({ error: 'invalid_grant' });
    }
    res.json({ access_token: 'unused', token_type: 'Bearer', id_token: pending.sign(pending) });
  });

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  issuer = `http://127.0.0.1:${server.address().port}`;

  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const signWith = key => pending => {
    const now = Math.floor(Date.now() / 1000);
    const head = encode({ alg: 'RS256', typ: 'JWT', kid: 'key-1' });
    const body = encode({ iss: issuer, aud: CLIENT_ID, iat: now, exp: now + 300, nonce: pending.nonce, ...pending.claims });
    return `${head}.${body}.${crypto.sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key).toString('base64url')}`;
  };

  return {
    issuer,
    seen,
    stop: () => new Promise(resolve => server.close(resolve)),
    // What the provider does when the visitor signs in on its page: -> a code
    signIn: (authorizeUrl, claims, { sign = signWith(privateKey) } = {}) => {
      const url = new URL(authorizeUrl);
      const code = crypto.randomBytes(8).toString('hex');
      codes.set(code, { nonce: url.searchParams.get('nonce'), challenge: url.searchParams.get('code_challenge'), claims, sign });
      return code;
    },
    signWith,
    otherKey: other.privateKey,
    unsigned: pending => {
      const now = Math.floor(Date.now() / 1000);
      return `${encode({ alg: 'none' })}.${encode({ iss: issuer, aud: CLIENT_ID, iat: now, exp: now + 300, nonce: pending.nonce, ...pending.claims })}.`;
    }
  };
};

// The browser ---------------------------------------------------------------------------

const cookieOf = res => (res.headers['set-cookie'] || []).map(cookie => cookie.split(';')[0]).join('; ');

describeWithKey('single sign-on (OpenID Connect)', () => {
  let provider;
  let app;
  let admin;

  const ana = { email: 'ana@example.com', role: 'member' };
  const claimsOf = (email, extra = {}) => ({ sub: `id-${email}`, email, email_verified: true, given_name: 'Ana', family_name: 'Lyst', ...extra });

  // Clicks "Continue with SSO": -> { authorizeUrl, cookie, state }
  const begin = async (next = null) => {
    const start = await request(app).get('/admin/api/auth/sso/oidc/start').query(next ? { next } : {});
    expect(start.status).toBe(302);
    const authorizeUrl = start.headers.location;
    return { authorizeUrl, cookie: cookieOf(start), state: new URL(authorizeUrl).searchParams.get('state') };
  };

  // Comes back from the provider with a code
  const comeBack = ({ cookie, state }, code) => {
    return request(app).get('/admin/api/auth/sso/oidc/callback').query({ code, state }).set('Cookie', cookie);
  };

  const expectError = (res, code) => {
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(`/admin/login?sso_error=${code}`);
    expect(cookieOf(res)).not.toContain('bd_session=');
  };

  beforeAll(async () => {
    provider = await startProvider();
    ({ app, admin } = createApp({
      models: [Thing],
      store: backdesk.memoryStore(),
      license: issueLicense(),
      publicUrl: 'https://admin.example.com/admin',
      users: [{ ...OWNER, role: 'admin' }, ana],
      sso: { oidc: { name: 'Acme SSO', issuer: provider.issuer, clientId: CLIENT_ID, clientSecret: CLIENT_SECRET } }
    }));
    await admin.backdesk.ready;
  });

  afterAll(async () => {
    await provider.stop();
  });

  let warn;
  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    warn.mockRestore();
  });

  test('the login page offers it, and a user with nothing but single sign-on can sign in', async () => {
    const status = (await request(app).get('/admin/api/auth/status')).body;
    expect(status.sso).toEqual([{ id: 'oidc', name: 'Acme SSO' }]);

    const { authorizeUrl, cookie, state } = await begin('/data/sso_things/all');
    const url = new URL(authorizeUrl);
    expect(`${url.origin}${url.pathname}`).toBe(`${provider.issuer}/authorize`);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: CLIENT_ID,
      redirect_uri: 'https://admin.example.com/admin/api/auth/sso/oidc/callback',
      response_type: 'code',
      scope: 'openid email profile',
      code_challenge_method: 'S256'
    });
    expect(url.searchParams.get('nonce')).toMatch(/^[\w-]{20,}$/);
    // Nothing secret goes to the browser: the PKCE verifier stays on the server
    expect(authorizeUrl).not.toContain(CLIENT_SECRET);

    const back = await comeBack({ cookie, state }, provider.signIn(authorizeUrl, claimsOf('Ana@Example.com')));
    expect(back.status).toBe(302);
    expect(back.headers.location).toBe('/admin/data/sso_things/all');
    const session = cookieOf(back);
    expect(session).toContain('bd_session=');
    // PKCE: the provider received the verifier of the challenge it was shown
    expect(provider.seen.verifiers.pop()).toMatch(/^[\w-]{40,}$/);

    const bootstrap = await request(app).get('/admin/api/app/bootstrap').set('Cookie', session);
    expect(bootstrap.body).toMatchObject({ role: 'member', user: { email: 'ana@example.com', firstname: 'Ana', lastname: 'Lyst' } });

    const owner = request.agent(app);
    await owner.post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password });
    const users = (await owner.get('/admin/api/app/users')).body.users;
    expect(users.find(user => user.email === ana.email)).toMatchObject({ is_active: true, methods: { password: false, email_code: false, sso: true } });
    expect(warn.mock.calls.map(call => call.join(' ')).some(line => line.includes('cannot sign in'))).toBe(false);
  });

  test('the provider proves an identity, the `users` option decides who comes in', async () => {
    const stranger = await begin();
    expectError(await comeBack(stranger, provider.signIn(stranger.authorizeUrl, claimsOf('stranger@example.com'))), 'unknown_user');

    // An email the provider did not verify is not an identity
    const unverified = await begin();
    expectError(await comeBack(unverified, provider.signIn(unverified.authorizeUrl, claimsOf(ana.email, { email_verified: false }))), 'email_not_verified');

    const noEmail = await begin();
    expectError(await comeBack(noEmail, provider.signIn(noEmail.authorizeUrl, { sub: 'x' })), 'no_email');
    expect(await admin.backdesk.store.count('session', {})).toBe(2);
  });

  test('a forged or replayed sign-in is refused', async () => {
    // Another browser (no cookie), a cookie of another sign-in, a state used twice
    const first = await begin();
    const code = provider.signIn(first.authorizeUrl, claimsOf(ana.email));
    expectError(await request(app).get('/admin/api/auth/sso/oidc/callback').query({ code, state: first.state }), 'invalid_state');
    const second = await begin();
    expectError(await comeBack({ cookie: second.cookie, state: first.state }, code), 'invalid_state');
    const third = await begin();
    expect((await comeBack(third, provider.signIn(third.authorizeUrl, claimsOf(ana.email)))).headers.location).toBe('/admin/');
    expectError(await comeBack(third, provider.signIn(third.authorizeUrl, claimsOf(ana.email))), 'invalid_state');

    // An ID token that is not what it should be
    const tokens = [
      // Signed by somebody else
      { sign: provider.signWith(provider.otherKey) },
      // Not signed at all
      { sign: provider.unsigned },
      // Made for another application
      { claims: { aud: 'another-app' } },
      // From another issuer
      { claims: { iss: 'https://evil.example.com' } },
      // Expired
      { claims: { exp: Math.floor(Date.now() / 1000) - 3600 } },
      // Of another sign-in
      { claims: { nonce: 'replayed' } }
    ];
    for (const token of tokens) {
      const attempt = await begin();
      const signedIn = provider.signIn(attempt.authorizeUrl, claimsOf(OWNER.email, token.claims || {}), token.sign ? { sign: token.sign } : {});
      expectError(await comeBack(attempt, signedIn), 'invalid_token');
    }

    // The visitor refused, or the code is not one of the provider
    const cancelled = await begin();
    expectError(await request(app).get('/admin/api/auth/sso/oidc/callback').query({ error: 'access_denied', state: cancelled.state }).set('Cookie', cancelled.cookie), 'access_denied');
    const wrongCode = await begin();
    expectError(await comeBack(wrongCode, 'not-a-code'), 'provider_error');
  });

  test('the page to come back to is a page of the app, never another site', async () => {
    for (const next of ['//evil.example.com', 'https://evil.example.com', '/\\evil.example.com', 'javascript:alert(1)']) {
      const attempt = await begin(next);
      const back = await comeBack(attempt, provider.signIn(attempt.authorizeUrl, claimsOf(ana.email)));
      expect(back.headers.location).toBe('/admin/');
    }
  });

  test('a Pro feature: without the license there is no button and no way in', async () => {
    const free = createApp({
      models: [Thing],
      store: backdesk.memoryStore(),
      users: [{ ...OWNER, role: 'admin' }, ana],
      sso: { oidc: { issuer: provider.issuer, clientId: CLIENT_ID, clientSecret: CLIENT_SECRET } }
    });
    expect((await request(free.app).get('/admin/api/auth/status')).body.sso).toEqual([]);
    const start = await request(free.app).get('/admin/api/auth/sso/oidc/start');
    expect(start.headers.location).toBe('/admin/login?sso_error=license_required');
    // Unknown provider
    expect((await request(app).get('/admin/api/auth/sso/google/start')).headers.location).toBe('/admin/login?sso_error=not_configured');
  });
});

describe('single sign-on: configuration', () => {
  test('known providers, and what is incomplete is reported and left out', () => {
    const sso = require('../src/auth/sso');
    const warnings = [];
    const providers = sso.normalize({
      google: { clientId: 'g', clientSecret: 's', hostedDomain: 'Acme.com' },
      microsoft: { clientId: 'm', clientSecret: 's', tenant: 'acme.onmicrosoft.com' },
      okta: { clientId: 'o', clientSecret: 's', domain: 'https://acme.okta.com/' },
      github: { clientId: 'gh', clientSecret: 's' },
      oidc: { clientId: 'k', clientSecret: 's', issuer: 'https://id.acme.com/realms/main/' }
    }, message => warnings.push(message));
    expect(providers.map(({ id, name, type, issuer }) => [id, name, type, issuer])).toEqual([
      ['google', 'Google', 'oidc', 'https://accounts.google.com'],
      ['microsoft', 'Microsoft', 'oidc', 'https://login.microsoftonline.com/acme.onmicrosoft.com/v2.0'],
      ['okta', 'Okta', 'oidc', 'https://acme.okta.com'],
      ['github', 'GitHub', 'github', undefined],
      ['oidc', 'SSO', 'oidc', 'https://id.acme.com/realms/main']
    ]);
    expect(providers[0].hostedDomain).toBe('acme.com');
    expect(warnings).toEqual([]);

    const broken = sso.normalize({
      // The environment variable is missing here
      google: { clientId: 'g', clientSecret: undefined },
      // Any Microsoft account: its email is not verified
      microsoft: { clientId: 'm', clientSecret: 's', tenant: 'common' },
      okta: { clientId: 'o', clientSecret: 's' },
      oidc: { clientId: 'k', clientSecret: 's', issuer: 'http://id.acme.com' },
      facebook: { clientId: 'f', clientSecret: 's' },
      github: 'yes'
    }, message => warnings.push(message));
    expect(broken).toEqual([]);
    expect(warnings).toHaveLength(6);

    // With your own login, signing in is not Backdesk's business
    expect(() => backdesk({ silent: true, models: [Thing], store: backdesk.memoryStore(), auth: async () => null, sso: {} })).toThrow(/"sso" option works with "users"/);
  });
});
