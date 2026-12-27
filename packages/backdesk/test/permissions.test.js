const fixtures = require('./fixtures');
const { XHR, OWNER, hasPrivateKey, issueLicense, createApp, login } = require('./helpers');

// Custom roles need the Pro license: the keys are signed with the real private key
const describeWithKey = hasPrivateKey ? describe : describe.skip;

// "Support": customers (update `notes` only, the VIP segment only) and orders (read + ship), nothing else
// "Analyst": reads everything but the secrets, and does not see one of the dashboards
const ROLES = {
  support: {
    name: 'Support',
    sections: ['data', 'collaboration'],
    models: {
      customers: { update: ['notes'], segments: ['vip'] },
      orders: { actions: ['ship'], segments: false }
    }
  },
  analyst: {
    models: { '*': 'read', secrets: false },
    dashboards: { finance: false }
  }
};

const SUPPORT = { email: 'support@example.com', role: 'support', password: 'support-password', firstname: 'Mia' };
const ANALYST = { email: 'analyst@example.com', role: 'analyst', password: 'analyst-password' };
const PLAIN = { email: 'plain@example.com', role: 'member', password: 'plain-password' };
const USERS = [{ ...OWNER, role: 'admin' }, SUPPORT, ANALYST, PLAIN];
// What a chart shows is the code of the host app: here a secret, to check who can run it
const count = title => ({ type: 'number', title, query: async () => 4242 });
const DASHBOARDS = [{ name: 'KPIs', blocks: [count('Orders')] }, { name: 'Finance', blocks: [count('Paid')] }, { name: 'Ops', blocks: [] }];

describeWithKey('permissions of a user with a role of the `roles` option', () => {
  let db;
  let app;
  let admin;
  let owner;
  let support;
  let analyst;
  let plain;
  let dashboardId;

  beforeAll(async () => {
    db = await fixtures.start();
    ({ app, admin } = createApp({ models: db.models, license: issueLicense(), roles: ROLES, users: USERS, dashboards: DASHBOARDS }));
    await admin.backdesk.ready;
    owner = await login(app, OWNER);
    support = await login(app, SUPPORT);
    analyst = await login(app, ANALYST);
    plain = await login(app, PLAIN);

    dashboardId = (await owner.get('/admin/api/app/dashboards/kpis')).body.dashboard._id;
  });

  afterAll(async () => {
    await db.stop();
  });

  test('the roles of the configuration are described to the admins, read-only', async () => {
    const body = (await owner.get('/admin/api/app/roles')).body;
    expect(body.licensed).toBe(true);
    expect(body.roles.map(role => [role.key, role.name])).toEqual([['support', 'Support'], ['analyst', 'analyst']]);

    const role = body.roles[0];
    expect(role.sections).toEqual(['data', 'collaboration']);
    expect(role.models).toEqual([
      { slug: 'customers', can_create: false, can_update: ['notes'], can_delete: false, can_use_actions: [], can_use_segments: ['vip'] },
      { slug: 'orders', can_create: false, can_update: [], can_delete: false, can_use_actions: ['ship'], can_use_segments: [] }
    ]);
    expect(role.members).toEqual([expect.objectContaining({ email: SUPPORT.email, firstname: 'Mia' })]);

    // "*" is the level of the models that are not listed
    expect(body.roles[1].models.map(model => model.slug)).toEqual(['customers', 'orders']);
    expect(body.roles[1]).toMatchObject({ dashboard_default: 'read', dashboards: { finance: 'none' } });

    const users = (await owner.get('/admin/api/app/users')).body.users;
    expect(users.find(user => user.email === SUPPORT.email)).toMatchObject({ role: 'member', role_key: 'support', role_name: 'Support' });
  });

  test('bootstrap only describes what the role can see', async () => {
    const body = (await support.get('/admin/api/app/bootstrap')).body;
    expect(body.role).toBe('member');
    expect(body.role_name).toBe('Support');
    expect(body.perm_ui).toEqual({
      visible_sections: ['data', 'collaboration'],
      visible_models: ['customers', 'orders'],
      visible_settings_sections: []
    });
    expect(body.models.map(model => model.slug)).toEqual(['customers', 'orders']);
    expect(JSON.stringify(body)).not.toContain('secrets');
    expect(body.models[0].perm_ui).toEqual({ can_create: false, can_update: ['notes'], can_delete: false, can_use_actions: [], can_use_segments: ['vip'] });
    expect(body.models[0].segments).toEqual([{ label: 'VIP', code: 'vip' }]);

    // A plain member: all the data, no settings
    const plainBody = (await plain.get('/admin/api/app/bootstrap')).body;
    expect(plainBody.role_name).toBeNull();
    expect(plainBody.perm_ui).toMatchObject({ visible_sections: ['data', 'dashboard', 'collaboration'], visible_models: ['*'], visible_settings_sections: [] });
    expect(plainBody.models.map(model => model.slug)).toEqual(['customers', 'orders', 'secrets']);
  });

  test('cannot read a forbidden model, by any road', async () => {
    const secret = await db.Secret.findOne().lean();
    const id = String(secret._id);

    const attempts = [
      support.get('/admin/api/models/secrets'),
      support.get(`/admin/api/models/secrets/${id}`),
      support.get('/admin/api/models/secrets/autocomplete').query({ s: 'api' }),
      support.get('/admin/api/models/secrets/refs').query({ ids: [id] }),
      support.get('/admin/api/models/secrets/actions').query({ ids: id, target: 'item' }),
      support.post('/admin/api/models/secrets/export_csv').set(XHR).send({ data: { ids: [id] } }),
      support.get('/admin/api/app/grid/model_overview/secrets'),
      support.get('/admin/api/app/feed').query({ model: 'secrets' }),
      support.post('/admin/api/app/feed').set(XHR).send({ type: 'thread', model_slug: 'secrets', item_ids: [id], thread_content: 'hello' })
    ];
    for (const attempt of attempts) {
      const res = await attempt;
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('not_authorized');
      expect(JSON.stringify(res.body)).not.toContain('top-secret-value');
    }

    // The authorized models work
    expect((await support.get('/admin/api/models/customers')).body.count).toBe(3);
    expect((await support.get('/admin/api/models/orders')).body.count).toBe(4);
    // A model referenced by an authorized model keeps resolving its labels
    expect((await support.get('/admin/api/models/customers/refs').query({ ids: [String(db.customers[0]._id)] })).status).toBe(200);
  });

  test('the label of a reference is chosen by the server, not by the AM-Ref-Fields header', async () => {
    // The browser asks for other fields of the referenced model: the answer does not change
    const greedy = JSON.stringify({ customers: 'email credit notes', orders: 'total', secrets: 'value' });
    const id = String(db.customers[0]._id);

    const orders = await support.get('/admin/api/models/orders')
      .query({ order: JSON.stringify([['reference', 'ASC']]) })
      .set('AM-Model-Fields', JSON.stringify(['reference', 'customer']))
      .set('AM-Ref-Fields', greedy);
    expect(orders.status).toBe(200);
    expect(orders.body.data[0].customer).toEqual({ type: 'ref', id, label: 'Ada Lovelace' });

    const refs = await support.get('/admin/api/models/customers/refs').query({ ids: [id] }).set('AM-Ref-Fields', greedy);
    expect(refs.body.data).toEqual([{ value: id, label: 'Ada Lovelace' }]);

    const auto = await support.get('/admin/api/models/customers/autocomplete').query({ s: 'ada@' }).set('AM-Ref-Fields', greedy);
    // Not searched in the email, not labelled with it
    expect(auto.body.data).toEqual([]);

    for (const res of [orders, refs, auto]) {
      expect(JSON.stringify(res.body)).not.toContain('ada@example.com');
    }

    // The reference fields declared in the code are the ones that are used
    const declared = createApp({
      models: db.models, license: issueLicense(), roles: ROLES, users: USERS, store: admin.backdesk.store,
      modelSettings: { customers: { reference_fields: ['name', 'plan'] } }
    });
    const after = await (await login(declared.app, SUPPORT)).get('/admin/api/models/customers/refs').query({ ids: [id] }).set('AM-Ref-Fields', greedy);
    expect(after.body.data).toEqual([{ value: id, label: 'Ada Lovelace pro' }]);
  });

  test('the audit entries of a forbidden model are hidden from the feed', async () => {
    const secret = await db.Secret.findOne().lean();
    await owner.put(`/admin/api/models/secrets/${secret._id}`).set(XHR).send({ data: { label: 'renamed' } });
    await owner.put(`/admin/api/models/customers/${db.customers[1]._id}`).set(XHR).send({ data: { notes: 'called' } });

    const ownerFeed = (await owner.get('/admin/api/app/feed').query({ section: 'all' })).body.activities;
    expect(ownerFeed.map(a => a.model_slug)).toEqual(['customers', 'secrets']);

    const supportFeed = (await support.get('/admin/api/app/feed').query({ section: 'all' })).body.activities;
    expect(supportFeed.map(a => a.model_slug)).toEqual(['customers']);
    expect((await support.get('/admin/api/app/feed_updates')).body.count.data).toBe(1);

    // No reaction / comment on an entry one cannot see
    const hidden = ownerFeed.find(a => a.model_slug === 'secrets');
    expect((await support.put(`/admin/api/app/feed/${hidden._id}`).set(XHR).send({ data: { type: 'comment', comment: 'hi' } })).status).toBe(403);
  });

  test('cannot update a forbidden field', async () => {
    const id = String(db.customers[0]._id);

    const allowed = await support.put(`/admin/api/models/customers/${id}`).set(XHR).send({ data: { notes: 'VIP, handle with care' } });
    expect(allowed.status).toBe(200);

    const forbidden = await support.put(`/admin/api/models/customers/${id}`).set(XHR).send({ data: { credit: 99999 } });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.code).toBe('not_authorized');

    // One forbidden field is enough to refuse the whole update
    const mixed = await support.put(`/admin/api/models/customers/${id}`).set(XHR).send({ data: { notes: 'x', credit: 99999 } });
    expect(mixed.status).toBe(403);

    const customer = await db.Customer.findById(id).lean();
    expect(customer.credit).toBe(120);
    expect(customer.notes).toBe('VIP, handle with care');

    // No update right at all on orders
    const order = await support.put(`/admin/api/models/orders/${db.orders[1]._id}`).set(XHR).send({ data: { total: 1 } });
    expect(order.status).toBe(403);
  });

  test('cannot create, cannot delete', async () => {
    const create = await support.post('/admin/api/models/customers/create').set(XHR).send({ data: { name: 'Intruder' } });
    expect(create.status).toBe(403);
    expect(await db.Customer.countDocuments({ name: 'Intruder' })).toBe(0);

    const del = await support.delete('/admin/api/models/customers').set(XHR).send({ ids: [String(db.customers[2]._id)] });
    expect(del.status).toBe(403);
    expect(del.body.code).toBe('not_authorized');
    expect(await db.Customer.countDocuments()).toBe(3);

    // "Delete" is not offered either
    const actions = await support.get('/admin/api/models/customers/actions').query({ ids: String(db.customers[2]._id), target: 'item' });
    expect(actions.body.list).toEqual([]);
  });

  test('actions and segments follow the role', async () => {
    const paid = String(db.orders[2]._id);

    const list = await support.get('/admin/api/models/orders/actions').query({ ids: paid, target: 'item' });
    expect(list.body.list.map(a => a.code)).toEqual(['ship']);

    expect((await support.post('/admin/api/models/orders/actions/ping').set(XHR).send({ item_ids: [paid] })).status).toBe(403);
    expect((await support.post('/admin/api/models/orders/actions/ship').set(XHR).send({ item_ids: [paid] })).status).toBe(200);

    const vip = await support.get('/admin/api/models/customers').query({ segment: JSON.stringify({ type: 'code', data: 'vip' }) });
    expect(vip.status).toBe(200);
    expect(vip.body.data.map(c => c.name)).toEqual(['Ada Lovelace']);

    const pro = await support.get('/admin/api/models/customers').query({ segment: JSON.stringify({ type: 'code', data: 'pro' }) });
    expect(pro.status).toBe(403);
  });

  test('sections and settings are closed', async () => {
    // No dashboard section for this role
    expect((await support.get('/admin/api/app/dashboards')).status).toBe(403);
    expect((await support.get(`/admin/api/app/grid/dashboard/${dashboardId}`)).status).toBe(403);
    // A plain member sees them all
    expect((await plain.get('/admin/api/app/dashboards')).body.dashboards).toHaveLength(3);
    expect((await plain.get(`/admin/api/app/grid/dashboard/${dashboardId}`)).body.blocks).toHaveLength(1);

    // Admin endpoints
    for (const call of [
      support.get('/admin/api/app/roles'),
      support.get('/admin/api/app/agents'),
      support.get('/admin/api/agent_logs'),
      support.delete('/admin/api/app/license').set(XHR)
    ]) {
      expect((await call).status).toBe(403);
    }
  });

  test('dashboards: all of them by default, hidden per slug', async () => {
    const finance = (await owner.get('/admin/api/app/dashboards/finance')).body.dashboard;

    expect((await analyst.get('/admin/api/app/dashboards')).body.dashboards.map(dashboard => dashboard.slug)).toEqual(['kpis', 'ops']);
    expect((await analyst.get('/admin/api/app/dashboards/finance')).status).toBe(403);
    expect((await analyst.get(`/admin/api/app/grid/dashboard/${finance._id}`)).status).toBe(403);
    expect((await analyst.get('/admin/api/app/grid/dashboard/finance')).status).toBe(403);
    const kpis = (await analyst.get(`/admin/api/app/grid/dashboard/${dashboardId}`)).body.blocks;
    expect(kpis.map(block => block.data.title)).toEqual(['Orders']);

    // Seeing a dashboard is what allows to run its charts
    const run = (agent, block) => agent.post(`/admin/api/app/blocks/${block._id}/query`).set(XHR).send({});
    const hidden = (await owner.get(`/admin/api/app/grid/dashboard/${finance._id}`)).body.blocks[0];
    expect((await run(analyst, kpis[0])).body).toEqual({ chart: { data: 4242 } });
    expect((await run(analyst, hidden)).status).toBe(403);
    expect((await run(owner, hidden)).body).toEqual({ chart: { data: 4242 } });
    // No dashboard section at all for the support role
    expect((await run(support, kpis[0])).status).toBe(403);
    expect((await run(plain, kpis[0])).status).toBe(200);

    // "read" on a model: no write, no action, every segment
    expect((await analyst.get('/admin/api/models/customers')).body.count).toBe(3);
    expect((await analyst.get('/admin/api/models/secrets')).status).toBe(403);
    expect((await analyst.put(`/admin/api/models/customers/${db.customers[0]._id}`).set(XHR).send({ data: { notes: 'x' } })).status).toBe(403);
    expect((await analyst.get('/admin/api/models/customers').query({ segment: JSON.stringify({ type: 'code', data: 'pro' }) })).status).toBe(200);
  });

  test('a new deploy changes the rights at once, the sessions stay', async () => {
    expect((await support.get('/admin/api/models/secrets')).status).toBe(403);
    const cookie = support.jar.getCookies({ path: '/admin', domain: '127.0.0.1', secure: false, script: false }).toValueString();
    const { request } = require('./helpers');

    const widened = createApp({
      models: db.models,
      license: issueLicense(),
      store: admin.backdesk.store,
      roles: { ...ROLES, support: { ...ROLES.support, models: { ...ROLES.support.models, secrets: 'read' } } },
      users: USERS
    });
    const asSupport = path => request(widened.app).get(path).set('Cookie', cookie);
    expect((await asSupport('/admin/api/models/secrets')).status).toBe(200);
    // Readable now, still not writable
    const secret = await db.Secret.findOne().lean();
    const write = await request(widened.app).put(`/admin/api/models/secrets/${secret._id}`).set('Cookie', cookie).set(XHR).send({ data: { value: 'x' } });
    expect(write.status).toBe(403);

    expect((await support.get('/admin/api/models/secrets')).status).toBe(403);
  });

  test('without the Pro license a role of the configuration lets nobody in', async () => {
    const free = createApp({ models: db.models, store: admin.backdesk.store, roles: ROLES, users: USERS });
    await free.admin.backdesk.ready;
    const { request } = require('./helpers');

    const attempt = await request(free.app).post('/admin/api/auth/login').set(XHR).send(SUPPORT);
    expect(attempt.status).toBe(402);
    expect(attempt.body).toMatchObject({ code: 'license_required', feature: 'roles' });
    // A session opened while the license was there is closed too
    const cookie = support.jar.getCookies({ path: '/admin', domain: '127.0.0.1', secure: false, script: false }).toValueString();
    expect((await request(free.app).get('/admin/api/models/customers').set('Cookie', cookie)).status).toBe(402);

    // The built-in roles are not affected
    const ownerAgent = await login(free.app, OWNER);
    expect((await ownerAgent.get('/admin/api/app/roles')).body.licensed).toBe(false);
  });
});
