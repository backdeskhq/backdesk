const mongoose = require('mongoose');
const backdesk = require('../index');
const { XHR, OWNER, hasPrivateKey, issueLicense, createApp, setupOwner, login, request } = require('./helpers');

// No database here: the models are never queried, Backdesk's own data is in the memory store
const Thing = mongoose.model('AuthThing', new mongoose.Schema({ name: String }));

const build = (options = {}) => createApp({ models: [Thing], store: backdesk.memoryStore(), ...options });
const raw = options => backdesk({ silent: true, models: [Thing], store: backdesk.memoryStore(), ...options });

describe('configuration: `users`, `roles`, `auth`', () => {
  test('without users nor auth nobody comes in, and the status says so', async () => {
    const admin = raw({ name: 'Acme admin' });
    const app = require('express')();
    app.use('/admin', admin);
    await admin.backdesk.ready;

    const status = await request(app).get('/admin/api/auth/status');
    expect(status.body).toEqual({
      configured: false,
      authenticated: false,
      external_auth: false,
      methods: { password: false, email_code: false },
      sso: [],
      login_url: null,
      logout_url: null,
      license_required: null,
      app: { name: 'Acme admin', thumbnail: null },
      locale: null
    });

    expect((await request(app).get('/admin/api/app/bootstrap')).status).toBe(401);
    const attempt = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password });
    expect(attempt.status).toBe(400);
    expect(attempt.body.code).toBe('not_configured');
  });

  test('a broken configuration throws at boot, with the reason', () => {
    const admin = { email: 'a@example.com', role: 'admin', password: 'a-password' };
    expect(() => raw({ users: [admin], auth: async () => null })).toThrow(/either the "users" option.*or the "auth" option/);
    expect(() => raw({ users: 'a@example.com' })).toThrow(/must be an array/);
    expect(() => raw({ users: [{ ...admin, email: 'nope' }] })).toThrow(/not a valid email/);
    expect(() => raw({ users: [admin, { ...admin, email: 'A@Example.com' }] })).toThrow(/share the email/);
    expect(() => raw({ users: [{ email: 'a@example.com', password: 'a-password' }] })).toThrow(/role.*"admin", "member"/);
    expect(() => raw({ users: [{ ...admin, role: 'support' }] })).toThrow(/"admin", "member"$/);
    expect(() => raw({ users: [{ ...admin, role: 'owner' }] })).toThrow(/role/);
    expect(() => raw({ roles: { admin: {} } })).toThrow(/reserved/);
    expect(() => raw({ roles: { support: { sections: ['settings'] } } })).toThrow(/unknown section/);
    expect(() => raw({ roles: { support: { models: { auth_thing: 'sometimes' } } } })).toThrow(/"read", "write"/);
    expect(() => raw({ auth: 'yes' })).toThrow(/must be a function/);
  });

  test('a user without a way to sign in is reported, never fatal', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app, admin } = build({
      users: [
        { ...OWNER, role: 'admin' },
        // The environment variable is missing in this environment
        { email: 'nopass@example.com', role: 'member', password: undefined },
        // No mailer: the code cannot be sent
        { email: 'code@example.com', role: 'member', emailCode: true }
      ]
    });
    await admin.backdesk.ready;
    expect(warn.mock.calls.map(call => call.join(' ')).filter(line => line.includes('cannot sign in'))).toHaveLength(2);
    warn.mockRestore();

    const attempt = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'nopass@example.com', password: 'undefined' });
    expect(attempt.status).toBe(401);
    const owner = await login(app, OWNER);
    const users = (await owner.get('/admin/api/app/users')).body;
    expect(users.users.map(user => [user.email, user.is_active])).toEqual([[OWNER.email, true], ['nopass@example.com', false], ['code@example.com', false]]);
    expect(users.count).toBe(3);
  });
});

describe('static users: password', () => {
  test('plain passwords and scrypt hashes; only the hash of the session token is stored', async () => {
    const hashed = await backdesk.hashPassword('hashed-password');
    expect(hashed).toMatch(/^scrypt\$32768\$8\$1\$/);
    const { app, admin } = build({
      users: [
        { ...OWNER, role: 'admin' },
        { email: 'Hash@Example.com', role: 'member', password: hashed }
      ]
    });
    await admin.backdesk.ready;
    const store = admin.backdesk.store;

    // Every configured user has a profile from the start, with the same id in every environment
    const profiles = await store.find('user', {});
    expect(profiles.map(user => user.email)).toEqual([OWNER.email, 'hash@example.com']);
    const elsewhere = build({ users: [{ email: 'hash@example.com', role: 'admin', password: 'another-one' }] });
    await elsewhere.admin.backdesk.ready;
    expect((await elsewhere.admin.backdesk.store.find('user', {}))[0]._id).toBe(profiles[1]._id);
    expect(JSON.stringify(profiles)).not.toContain('password');
    expect(profiles[0]).toMatchObject({ firstname: 'Olive', lastname: 'Owner' });
    expect(profiles[1]).toMatchObject({ firstname: 'Hash', lastname: '' });

    const agent = await login(app, { email: 'hash@example.com', password: 'hashed-password' });
    expect((await agent.get('/admin/api/app/bootstrap')).body).toMatchObject({ role: 'member', user: { email: 'hash@example.com' } });
    // The hash itself is not a password
    expect((await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'hash@example.com', password: hashed })).status).toBe(401);

    const sessions = await store.find('session', {});
    expect(sessions).toHaveLength(1);
    expect(JSON.stringify(sessions)).not.toContain('hashed-password');
    expect((await agent.get('/admin/api/auth/status')).body).toMatchObject({ configured: true, authenticated: true, methods: { password: true, email_code: false } });
  });

  test('the configuration is read at every request: removed user, new role, rotated password', async () => {
    const store = backdesk.memoryStore();
    const mia = { email: 'mia@example.com', role: 'member', password: 'mia-password' };
    const first = build({ store, users: [{ ...OWNER, role: 'admin' }, mia] });
    await first.admin.backdesk.ready;
    const agent = await login(first.app, mia);
    const cookie = agent.jar.getCookies({ path: '/admin', domain: '127.0.0.1', secure: false, script: false }).toValueString();
    const asMia = app => request(app).get('/admin/api/app/bootstrap').set('Cookie', cookie);
    expect((await asMia(first.app)).body.role).toBe('member');

    // Next deploy: promoted
    const promoted = build({ store, users: [{ ...OWNER, role: 'admin' }, { ...mia, role: 'admin' }] });
    expect((await asMia(promoted.app)).body.role).toBe('admin');

    // Password rotated: the session opened with the old one is closed
    const rotated = build({ store, users: [{ ...OWNER, role: 'admin' }, { ...mia, password: 'a-new-password' }] });
    expect((await asMia(rotated.app)).status).toBe(401);

    // Removed from the list: no session, no login. The profile stays for the history.
    const again = await login(first.app, mia);
    const removed = build({ store, users: [{ ...OWNER, role: 'admin' }] });
    const againCookie = again.jar.getCookies({ path: '/admin', domain: '127.0.0.1', secure: false, script: false }).toValueString();
    expect((await request(removed.app).get('/admin/api/app/bootstrap').set('Cookie', againCookie)).status).toBe(401);
    expect((await request(removed.app).post('/admin/api/auth/login').set(XHR).send(mia)).status).toBe(401);
    expect(await store.count('user', {})).toBe(2);
    const owner = await login(removed.app, OWNER);
    expect((await owner.get('/admin/api/app/users')).body.users.map(user => user.email)).toEqual([OWNER.email]);
  });

  test('users and roles are read-only: the management endpoints are gone', async () => {
    const { app, admin } = build();
    const owner = await setupOwner(app, admin);
    const list = (await owner.get('/admin/api/app/users')).body;
    expect(list).toEqual({ users: expect.any(Array), count: 1, managed_by: 'config' });
    expect(list.users[0]).toMatchObject({ email: OWNER.email, role: 'admin', role_key: 'admin', role_name: null, methods: { password: true, email_code: false }, is_active: true });
    const id = list.users[0]._id;

    for (const call of [
      owner.post('/admin/api/app/users').set(XHR).send({ user: { email: 'x@example.com', role: 'admin' } }),
      owner.put(`/admin/api/app/users/${id}`).set(XHR).send({ user: { role: 'member' } }),
      owner.delete(`/admin/api/app/users/${id}`).set(XHR),
      owner.post(`/admin/api/app/users/${id}/access`).set(XHR).send({ bool: false }),
      owner.post('/admin/api/app/roles').set(XHR).send({ role: { name: 'Root' } }),
      owner.put('/admin/api/app/account/email').set(XHR).send({ email: 'x@example.com', current_password: OWNER.password }),
      owner.put('/admin/api/app/account/password').set(XHR).send({ current_password: OWNER.password, password: 'another-password' }),
      request(app).post('/admin/api/auth/setup').set(XHR).send({ email: 'x@example.com', password: 'another-password' }),
      request(app).post('/admin/api/auth/forgot').set(XHR).send({ email: OWNER.email })
    ]) {
      expect((await call).status).toBe(404);
    }
  });

  test('profile: name and picture only', async () => {
    const { app, admin } = build();
    const owner = await setupOwner(app, admin);
    expect((await owner.put('/admin/api/app/account').set(XHR).send({ thumbnail: 'javascript:alert(1)' })).status).toBe(400);
    expect((await owner.put('/admin/api/app/account').set(XHR).send({ thumbnail: `data:image/png;base64,${'A'.repeat(110 * 1024)}` })).status).toBe(400);
    const ok = await owner.put('/admin/api/app/account').set(XHR).send({ thumbnail: 'data:image/png;base64,iVBORw0KGgo=', email: 'other@example.com' });
    expect(ok.status).toBe(200);
    expect(ok.body.user).toMatchObject({ email: OWNER.email, thumbnail: 'data:image/png;base64,iVBORw0KGgo=' });
  });
});

describe('static users: code sent by email (`emailCode`, per user)', () => {
  const setup = () => {
    const sent = [];
    const built = build({
      mailer: async message => {
        sent.push(message);
      },
      users: [
        { ...OWNER, role: 'admin' },
        // The code only
        { email: 'code@example.com', role: 'member', emailCode: true },
        // Both
        { email: 'both@example.com', role: 'member', password: 'both-password', emailCode: true }
      ]
    });
    const ask = email => request(built.app).post('/admin/api/auth/code').set(XHR).send({ email });
    const enter = (email, code) => request(built.app).post('/admin/api/auth/login').set(XHR).send({ email, code });
    const flush = () => new Promise(resolve => setImmediate(resolve));
    return { ...built, sent, ask, enter, flush };
  };

  test('a 6-digit code, emailed, works once', async () => {
    const { app, admin, sent, ask, enter, flush } = setup();
    await admin.backdesk.ready;
    expect((await request(app).get('/admin/api/auth/status')).body.methods).toEqual({ password: true, email_code: true });

    expect((await ask('Code@Example.com')).body).toEqual({});
    await flush();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: 'login_code', to: 'code@example.com' });
    const code = sent[0].code;
    expect(code).toMatch(/^\d{6}$/);
    expect(sent[0].text).toContain(code);
    // Only its HMAC is stored
    expect(JSON.stringify(await admin.backdesk.store.find('login_code', {}))).not.toContain(code);

    const wrong = await enter('code@example.com', code === '000000' ? '111111' : '000000');
    expect(wrong.status).toBe(401);
    expect(wrong.body.code).toBe('invalid_credentials');

    const agent = request.agent(app);
    const good = await agent.post('/admin/api/auth/login').set(XHR).send({ email: 'code@example.com', code: ` ${code} ` });
    expect(good.status).toBe(200);
    expect((await agent.get('/admin/api/app/bootstrap')).body.user.email).toBe('code@example.com');

    // Single use
    expect((await enter('code@example.com', code)).status).toBe(401);
    // This user has no password at all
    expect((await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'code@example.com', password: code })).status).toBe(401);
  });

  test('per user: nothing is sent to a user without `emailCode`, and the answer is the same', async () => {
    const { app, admin, sent, ask, enter, flush } = setup();
    await admin.backdesk.ready;

    const known = await ask(OWNER.email);
    const unknown = await ask('nobody@example.com');
    await flush();
    expect(known.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(sent).toHaveLength(0);
    expect((await enter(OWNER.email, '123456')).status).toBe(401);

    // Password or code, as the user likes
    await ask('both@example.com');
    await flush();
    expect((await enter('both@example.com', sent[0].code)).status).toBe(200);
    expect((await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'both@example.com', password: 'both-password' })).status).toBe(200);
  });

  test('5 wrong attempts kill the code; a new code replaces the previous one; codes expire', async () => {
    const { admin, sent, ask, enter, flush } = setup();
    await admin.backdesk.ready;
    const store = admin.backdesk.store;
    const clearAttempts = () => store.removeWhere('bruteforce', {});

    await ask('code@example.com');
    await flush();
    const first = sent[0].code;
    const other = first === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      expect((await enter('code@example.com', other)).status).toBe(401);
      // Not the per-IP limit: the code itself counts its attempts
      await clearAttempts();
    }
    expect((await enter('code@example.com', first)).status).toBe(401);

    await ask('code@example.com');
    await ask('code@example.com');
    await flush();
    expect(sent).toHaveLength(3);
    expect(await store.count('login_code', {})).toBe(1);
    await clearAttempts();
    if (sent[1].code !== sent[2].code) {
      expect((await enter('code@example.com', sent[1].code)).status).toBe(401);
    }

    const [doc] = await store.find('login_code', {});
    await store.update('login_code', doc._id, { expires_at: new Date(Date.now() - 1000).toISOString() });
    expect((await enter('code@example.com', sent[2].code)).status).toBe(401);
  });

  test('asking for codes is limited per email + IP, and per email whatever the IP', async () => {
    const { admin, sent, ask, flush } = setup();
    await admin.backdesk.ready;
    const store = admin.backdesk.store;

    for (let i = 0; i < 5; i++) {
      expect((await ask('code@example.com')).status).toBe(200);
    }
    expect((await ask('code@example.com')).status).toBe(429);
    await flush();
    expect(sent).toHaveLength(5);

    // From other IPs: 10 codes per email per 15 minutes, then silence
    const perEmail = require('../src/utils').sha256('code_sent|code@example.com|*');
    for (let i = 0; i < 8; i++) {
      for (const doc of await store.find('bruteforce', {})) {
        if ((await store.findOne('bruteforce', { ref: perEmail }))._id !== doc._id) {
          await store.remove('bruteforce', doc._id);
        }
      }
      expect((await ask('code@example.com')).status).toBe(200);
    }
    await flush();
    expect(sent).toHaveLength(10);
  });
});

describe('sessions, CSRF, login', () => {
  let app;
  let admin;
  let ownerAgent;

  beforeAll(async () => {
    ({ app, admin } = build());
    ownerAgent = await setupOwner(app, admin);
  });

  test('every non-GET /api request needs X-Requested-With', async () => {
    const res = await ownerAgent.put('/admin/api/app/account').send({ firstname: 'X' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('csrf');

    const login = await request(app).post('/admin/api/auth/login').send({ email: OWNER.email, password: OWNER.password });
    expect(login.status).toBe(403);
    expect(login.body.code).toBe('csrf');

    const ok = await ownerAgent.put('/admin/api/app/account').set(XHR).send({ firstname: 'Olivia' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.firstname).toBe('Olivia');
  });

  test('login, logout', async () => {
    const agent = request.agent(app);
    const bad = await agent.post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: 'not-the-password' });
    expect(bad.status).toBe(401);
    expect(bad.body.code).toBe('invalid_credentials');

    const unknown = await agent.post('/admin/api/auth/login').set(XHR).send({ email: 'nobody@example.com', password: 'not-the-password' });
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(bad.body);

    const good = await agent.post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email.toUpperCase(), password: OWNER.password });
    expect(good.status).toBe(200);
    expect(good.body.user).toEqual({ _id: expect.any(String), email: OWNER.email, firstname: 'Olive', lastname: 'Owner', thumbnail: null });
    expect((await agent.get('/admin/api/app/bootstrap')).status).toBe(200);

    const logout = await agent.post('/admin/api/auth/logout').set(XHR).send({});
    expect(logout.status).toBe(200);
    expect((await agent.get('/admin/api/app/bootstrap')).status).toBe(401);
  });

  test('a forged or unknown cookie is not a session', async () => {
    const res = await request(app).get('/admin/api/app/bootstrap').set('Cookie', 'bd_session=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    expect(res.status).toBe(401);
  });

  test('JSON bodies cannot smuggle query operators into the auth endpoints', async () => {
    const res = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: { $ne: '' }, password: { $ne: '' } });
    expect(res.status).toBe(400);

    const code = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, code: { $ne: '' } });
    expect(code.status).toBe(400);
    expect((await request(app).post('/admin/api/auth/code').set(XHR).send({ email: { $gt: '' } })).status).toBe(400);
  });

  test('brute force: 5 failed logins per email + IP, then 429 for 15 minutes', async () => {
    const attempt = password => request(app).post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password });

    for (let i = 0; i < 5; i++) {
      expect((await attempt(`wrong-password-${i}`)).status).toBe(401);
    }
    const blocked = await attempt('wrong-password-6');
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('too_many_attempts');

    // Even the right password is refused while blocked
    expect((await attempt(OWNER.password)).status).toBe(429);

    // Another email is not affected
    const other = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'someone@example.com', password: 'whatever-pass' });
    expect(other.status).toBe(401);

    // The window expires
    const store = admin.backdesk.store;
    const attempts = await store.find('bruteforce', {});
    for (const doc of attempts) {
      await store.update('bruteforce', doc._id, { first_at: new Date(Date.now() - 16 * 60 * 1000).toISOString() });
    }
    expect((await attempt(OWNER.password)).status).toBe(200);
  });

  test('brute force: changing IP does not give more tries (20 failures per email, whatever the IP)', async () => {
    const built = raw({ users: [{ ...OWNER, role: 'admin' }] });
    const proxied = require('express')();
    // The test plays the proxy: the address of each visitor is the one of X-Forwarded-For
    proxied.set('trust proxy', true);
    proxied.use('/admin', built);
    await built.backdesk.ready;
    const attempt = (ip, password) => request(proxied).post('/admin/api/auth/login').set(XHR).set('X-Forwarded-For', ip).send({ email: OWNER.email, password });

    // One failure per address: none of them reaches its own limit of 5
    for (let i = 0; i < 20; i++) {
      expect((await attempt(`203.0.113.${i}`, `wrong-password-${i}`)).status).toBe(401);
    }
    expect((await attempt('198.51.100.7', 'wrong-password-again')).status).toBe(429);
    // The right password too, from an address never seen
    expect((await attempt('198.51.100.8', OWNER.password)).status).toBe(429);
  });

  test('behind a proxy the app does not trust, a warning says how to fix it, once', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const status = target => request(target).get('/admin/api/auth/status').set('X-Forwarded-For', '203.0.113.9');

    const trusted = require('express')();
    trusted.set('trust proxy', 1);
    trusted.use('/admin', raw({ users: [{ ...OWNER, role: 'admin' }] }));
    await status(trusted);
    expect(warn).not.toHaveBeenCalled();

    const untrusted = require('express')();
    untrusted.use('/admin', raw({ users: [{ ...OWNER, role: 'admin' }] }));
    await status(untrusted);
    await status(untrusted);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("app.set('trust proxy', 1)");
    warn.mockRestore();
  });

  test('an expired session is refused', async () => {
    const agent = request.agent(app);
    await agent.post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password });
    expect((await agent.get('/admin/api/app/bootstrap')).status).toBe(200);

    const store = admin.backdesk.store;
    const sessions = await store.find('session', { order: 'desc', limit: 1 });
    await store.update('session', sessions[0]._id, { expires_at: new Date(Date.now() - 1000).toISOString() });
    expect((await agent.get('/admin/api/app/bootstrap')).status).toBe(401);
  });
});

describe('custom login (`auth` option)', () => {
  const custom = (options = {}) => build({
    auth: async req => {
      const email = req.headers['x-user'];
      if (!email) {
        return null;
      }
      return { email, firstname: 'Host', lastname: 'User', role: req.headers['x-role'] };
    },
    ...options
  });
  const as = (app, email, role) => {
    const call = request(app).get('/admin/api/app/bootstrap').set('x-user', email);
    return role ? call.set('x-role', role) : call;
  };

  test('the host app says who comes in and with which rights; no rights, no access', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { app, admin } = custom();
    await admin.backdesk.ready;

    const status = await request(app).get('/admin/api/auth/status');
    expect(status.body).toMatchObject({ configured: true, authenticated: false, external_auth: true, methods: { password: false, email_code: false }, login_url: null, logout_url: null });
    expect((await request(app).get('/admin/api/app/bootstrap')).status).toBe(401);

    const boss = await as(app, 'boss@example.com', 'admin');
    expect(boss.status).toBe(200);
    expect(boss.body).toMatchObject({ role: 'admin', user: { email: 'boss@example.com', firstname: 'Host' } });
    expect((await as(app, 'intern@example.com', 'member')).body.role).toBe('member');

    // No role, an unknown role, the old "owner": refused, and the first visitor gets nothing special
    for (const role of [null, 'superuser', 'owner', 'support']) {
      const res = await as(app, 'nobody@example.com', role);
      expect(res.status).toBe(401);
    }
    expect(await admin.backdesk.store.findOne('user', { ref: 'nobody@example.com' })).toBeNull();
    expect(warn.mock.calls.map(call => call.join(' ')).some(line => line.includes('access refused'))).toBe(true);
    warn.mockRestore();

    // The rights are read at every request
    expect((await as(app, 'intern@example.com', 'admin')).body.role).toBe('admin');
    expect((await request(app).get('/admin/api/app/roles').set('x-user', 'intern@example.com').set('x-role', 'member')).status).toBe(403);

    const login = await request(app).post('/admin/api/auth/login').set(XHR).send({ email: 'boss@example.com', password: 'whatever-pass' });
    expect(login.status).toBe(400);
    expect(login.body.code).toBe('external_auth');

    // CSRF still applies
    const csrf = await request(app).put('/admin/api/app/account').set('x-user', 'boss@example.com').set('x-role', 'admin').send({ firstname: 'B' });
    expect(csrf.status).toBe(403);

    const users = (await request(app).get('/admin/api/app/users').set('x-user', 'boss@example.com').set('x-role', 'admin')).body;
    expect(users).toMatchObject({ count: 2, managed_by: 'auth' });
    expect(users.users.map(user => [user.email, user.role_key])).toEqual([['boss@example.com', 'admin'], ['intern@example.com', 'member']]);
  });

  test('`loginUrl` and `logoutUrl`: where the login of the host app is', async () => {
    const { app } = custom({ loginUrl: '/login?redirect={url}', logoutUrl: 'https://app.example.com/logout' });
    expect((await request(app).get('/admin/api/auth/status')).body).toMatchObject({ login_url: '/login?redirect={url}', logout_url: 'https://app.example.com/logout' });

    // Not a path of the site nor an https address: ignored. And they mean nothing with `users`.
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const unsafe = custom({ loginUrl: 'javascript:alert(1)', logoutUrl: '//evil.example.com' });
    expect((await request(unsafe.app).get('/admin/api/auth/status')).body).toMatchObject({ login_url: null, logout_url: null });
    const withUsers = build({ loginUrl: '/login' });
    expect((await request(withUsers.app).get('/admin/api/auth/status')).body.login_url).toBeNull();
    expect(warn.mock.calls.map(call => call.join(' ')).filter(line => line.includes('Url" option'))).toHaveLength(3);
    warn.mockRestore();
  });

  test('no limit on the number of people, with or without a license', async () => {
    const { app, admin } = custom();
    await admin.backdesk.ready;
    for (const name of ['one', 'two', 'three', 'four', 'five']) {
      expect((await as(app, `${name}@example.com`, 'member')).status).toBe(200);
    }
  });

  test('a role of the `roles` option can be returned (Pro)', async () => {
    const roles = { support: { name: 'Support', models: { auth_thing: 'read' } } };
    const free = custom({ roles });
    await free.admin.backdesk.ready;
    const gated = await as(free.app, 'sam@example.com', 'support');
    expect(gated.status).toBe(402);
    expect(gated.body).toMatchObject({ code: 'license_required', feature: 'roles' });

    if (!hasPrivateKey) {
      return;
    }
    const pro = custom({ roles, license: issueLicense() });
    await pro.admin.backdesk.ready;
    const sam = await as(pro.app, 'sam@example.com', 'support');
    expect(sam.status).toBe(200);
    expect(sam.body).toMatchObject({ role: 'member', role_name: 'Support' });
    expect(sam.body.models.map(model => [model.slug, model.perm_ui.can_create])).toEqual([['auth_thing', false]]);
  });
});
