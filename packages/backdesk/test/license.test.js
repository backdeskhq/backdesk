const mongoose = require('mongoose');
const backdesk = require('../index');
const license = require('../src/license');
const { XHR, OWNER, hasPrivateKey, issueLicense, createApp, setupOwner, login, request } = require('./helpers');

const Thing = mongoose.model('LicenseThing', new mongoose.Schema({ name: String }));
const build = (options = {}) => createApp({ models: [Thing], store: backdesk.memoryStore(), ...options });

const describeWithKey = hasPrivateKey ? describe : describe.skip;

const member = name => ({ email: `${name}@example.com`, role: 'member', password: `${name}-password` });
const FIVE_USERS = [{ ...OWNER, role: 'admin' }, member('two'), member('three'), member('four'), member('five')];
const ROLES = { support: { models: { license_thing: 'read' } } };

describe('license: free plan (no key)', () => {
  test('describe() without a key is the free plan', () => {
    expect(license.describe(null)).toEqual({
      plan: 'free',
      valid: false,
      features: { roles: false, agents: false, ip_restriction: false, sso: false }
    });
  });

  test('garbage keys are refused without throwing', () => {
    ['', 'nope', 'BD1', 'BD1..', 'BD1.a.b', 'BD2.e30.AAAA', 'BD1.e30', `BD1.${'A'.repeat(5000)}.AAAA`, null, 42, {}].forEach(key => {
      const result = license.verify(key);
      expect(result.valid).toBe(false);
      expect(['malformed', 'bad_signature']).toContain(result.reason);
    });
  });

  test('the number of users is not limited', async () => {
    const { app, admin } = build({ users: FIVE_USERS });
    const ownerAgent = await setupOwner(app, admin);

    const bootstrap = await ownerAgent.get('/admin/api/app/bootstrap');
    expect(bootstrap.body.license).toEqual({ plan: 'free', valid: false, features: { roles: false, agents: false, ip_restriction: false, sso: false } });
    expect(bootstrap.body.features).toMatchObject({ agents: false, mcp: false });

    await login(app, member('five'));
    const users = (await ownerAgent.get('/admin/api/app/users')).body;
    expect(users.count).toBe(5);
    expect(users.users.every(user => user.is_active)).toBe(true);
  });

  test('custom roles and AI agents are gated on the server', async () => {
    const { app, admin } = build({ roles: ROLES, users: [{ ...OWNER, role: 'admin' }, { ...member('sam'), role: 'support' }] });
    const ownerAgent = await setupOwner(app, admin);

    const sam = await request(app).post('/admin/api/auth/login').set(XHR).send(member('sam'));
    expect(sam.status).toBe(402);
    expect(sam.body).toMatchObject({ code: 'license_required', feature: 'roles' });

    // Listing roles stays open (the UI shows the upsell)
    expect((await ownerAgent.get('/admin/api/app/roles')).body).toMatchObject({ licensed: false, roles: [{ key: 'support' }] });

    for (const call of [
      ownerAgent.get('/admin/api/app/agents'),
      ownerAgent.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Bot', models: ['*'] } }),
      ownerAgent.get('/admin/api/agent_requests'),
      ownerAgent.get('/admin/api/agent_logs'),
      request(app).post('/admin/mcp').send({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    ]) {
      const res = await call;
      expect(res.status).toBe(402);
      expect(res.body).toMatchObject({ code: 'license_required', feature: 'agents' });
    }
  });

  test('IP restriction (`authorizedIps`) without the license: nobody comes in, rather than everybody', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { app, admin } = build({ authorizedIps: ['127.0.0.1'] });
    await admin.backdesk.ready;
    expect(error.mock.calls.map(call => call.join(' ')).some(line => line.includes('authorizedIps'))).toBe(true);
    error.mockRestore();

    for (const call of [
      request(app).get('/admin/api/auth/status'),
      request(app).post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password }),
      request(app).post('/admin/mcp').send({ jsonrpc: '2.0', id: 1, method: 'initialize' })
    ]) {
      const res = await call;
      expect(res.status).toBe(402);
      expect(res.body).toMatchObject({ code: 'license_required', feature: 'ip_restriction' });
    }
    // The page itself is static: it loads, and shows what to do
    expect((await request(app).get('/admin')).status).toBe(200);
  });

  test('an invalid key cannot be saved', async () => {
    const { app, admin } = build();
    const ownerAgent = await setupOwner(app, admin);
    const res = await ownerAgent.put('/admin/api/app/license').set(XHR).send({ key: 'BD1.e30.AAAA' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'invalid_license', reason: 'bad_signature' });
    expect((await ownerAgent.get('/admin/api/app/license')).body.plan).toBe('free');
  });
});

describeWithKey('license: Pro keys (signed with .keys/license-private.pem)', () => {
  test('a valid key', () => {
    const key = issueLicense({ email: 'Buyer@Example.com', projects: 'unlimited' });
    expect(key).toMatch(/^BD1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

    const result = license.verify(key);
    expect(result.valid).toBe(true);
    expect(result.payload).toMatchObject({ email: 'buyer@example.com', plan: 'pro', projects: 'unlimited' });
    expect(result.payload).not.toHaveProperty('updates_until');

    expect(license.describe(key)).toMatchObject({
      plan: 'pro',
      valid: true,
      email: 'buyer@example.com',
      projects: 'unlimited',
      features: { roles: true, agents: true, ip_restriction: true, sso: true }
    });
  });

  test('a tampered key is refused', () => {
    const key = issueLicense({ projects: 1 });
    const [prefix, payload, signature] = key.split('.');

    // Payload changed, signature kept
    const forged = Buffer.from(JSON.stringify({
      ...JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')),
      projects: 'unlimited',
      email: 'someone-else@example.com'
    })).toString('base64url');
    expect(license.verify(`${prefix}.${forged}.${signature}`)).toMatchObject({ valid: false, reason: 'bad_signature' });

    // Signature changed
    const flipped = signature.slice(0, -2) + (signature.endsWith('AA') ? 'BB' : 'AA');
    expect(license.verify(`${prefix}.${payload}.${flipped}`)).toMatchObject({ valid: false, reason: 'bad_signature' });

    // Signed by another key
    const crypto = require('crypto');
    const other = crypto.generateKeyPairSync('ed25519').privateKey;
    const otherSignature = crypto.sign(null, Buffer.from(payload, 'base64url'), other).toString('base64url');
    expect(license.verify(`${prefix}.${payload}.${otherSignature}`)).toMatchObject({ valid: false, reason: 'bad_signature' });
  });

  test('a key never expires, whatever its age', () => {
    const key = issueLicense({ issuedAt: '2020-01-01' });
    expect(license.verify(key)).toMatchObject({ valid: true, payload: { issued_at: '2020-01-01' } });
    expect(license.describe(key)).toMatchObject({ plan: 'pro', valid: true });
  });

  test('a key pasted in the UI unlocks roles and agents; removing it locks them again', async () => {
    const sam = { ...member('sam'), role: 'support' };
    const { app, admin } = build({ roles: ROLES, users: [...FIVE_USERS.slice(0, 2), sam, ...FIVE_USERS.slice(2)] });
    const ownerAgent = await setupOwner(app, admin);
    const attempt = user => request(app).post('/admin/api/auth/login').set(XHR).send(user);
    expect((await attempt(sam)).status).toBe(402);

    const saved = await ownerAgent.put('/admin/api/app/license').set(XHR).send({ key: issueLicense() });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ plan: 'pro', valid: true, features: { roles: true, agents: true, ip_restriction: true, sso: true } });

    const five = await login(app, member('five'));
    const samAgent = await login(app, sam);
    expect((await ownerAgent.get('/admin/api/app/users')).body).toMatchObject({ count: 6 });
    expect((await samAgent.get('/admin/api/app/bootstrap')).body.role_name).toBe('support');

    const agents = await ownerAgent.get('/admin/api/app/agents');
    expect(agents.status).toBe(200);
    expect(agents.body.agents).toEqual([]);
    expect(agents.body.mcp_url).toMatch(/\/admin\/mcp$/);

    const bootstrap = await ownerAgent.get('/admin/api/app/bootstrap');
    expect(bootstrap.body.features).toMatchObject({ agents: true, mcp: true });

    const removed = await ownerAgent.delete('/admin/api/app/license').set(XHR);
    expect(removed.body.plan).toBe('free');
    // Back to the free plan: no custom role, still no limit on the number of users
    expect((await five.get('/admin/api/app/bootstrap')).status).toBe(200);
    expect((await samAgent.get('/admin/api/app/bootstrap')).status).toBe(402);
    expect((await ownerAgent.get('/admin/api/app/bootstrap')).status).toBe(200);
    expect((await ownerAgent.get('/admin/api/app/users')).body.users).toHaveLength(6);
  });

  test('IP restriction: exact addresses, IPv4 ranges, IPv4 seen through IPv6', async () => {
    // supertest calls from 127.0.0.1, which Node may report as ::ffff:127.0.0.1
    const status = options => {
      const { app } = build({ license: issueLicense(), ...options });
      return request(app).get('/admin/api/auth/status');
    };
    expect((await status({ authorizedIps: ['127.0.0.1'] })).status).toBe(200);
    expect((await status({ authorizedIps: ['::ffff:127.0.0.1'] })).status).toBe(200);
    expect((await status({ authorizedIps: ['203.0.113.10', '127.0.0.0/8'] })).status).toBe(200);
    expect((await status({ authorizedIps: ['127.0.0.1/32'] })).status).toBe(200);

    for (const authorizedIps of [['203.0.113.10'], ['10.0.0.0/8', '192.168.1.0/24'], ['127.0.1.0/24'], ['nope', '127.0.0.1/99', '']]) {
      const res = await status({ authorizedIps });
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('not_authorized_ip');
    }

    // Checked before the credentials, on the MCP endpoint too
    const { app } = build({ license: issueLicense(), authorizedIps: ['203.0.113.10'] });
    expect((await request(app).post('/admin/api/auth/login').set(XHR).send({ email: OWNER.email, password: OWNER.password })).body.code).toBe('not_authorized_ip');
    expect((await request(app).post('/admin/mcp').send({ jsonrpc: '2.0', id: 1, method: 'initialize' })).body.code).toBe('not_authorized_ip');
  });

  test('the `license` option (or BACKDESK_LICENSE) works without touching the UI', async () => {
    const { app, admin } = build({ license: issueLicense() });
    const ownerAgent = await setupOwner(app, admin);
    expect((await ownerAgent.get('/admin/api/app/license')).body).toMatchObject({ plan: 'pro', valid: true });
    expect((await ownerAgent.get('/admin/api/app/agents')).status).toBe(200);
  });
});
