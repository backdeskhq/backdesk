const fixtures = require('./fixtures');
const { XHR, OWNER, createApp, setupOwner, login, request } = require('./helpers');

const MIA = { email: 'mia@example.com', role: 'member', password: 'mia-password', firstname: 'Mia', lastname: 'Member' };

// End to end on the Mongoose connector, through the HTTP API, with Backdesk's own
// data in the same MongoDB (collection `_backdesk`).
let db;
let app;
let admin;
let owner;

beforeAll(async () => {
  db = await fixtures.start();
  ({ app, admin } = createApp({ models: db.models, name: 'Shop', users: [{ ...OWNER, role: 'admin' }, MIA] }));
  owner = await setupOwner(app, admin);
});

afterAll(async () => {
  await db.stop();
});

const feedTypes = async query => {
  const res = await owner.get('/admin/api/app/feed').query(query);
  expect(res.status).toBe(200);
  return res.body.activities;
};

describe('bootstrap', () => {
  test('describes the app, the models and the permissions in one call', async () => {
    const res = await owner.get('/admin/api/app/bootstrap');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');

    const body = res.body;
    expect(body.app).toEqual({ name: 'Shop', thumbnail: null, database: 'mongodb', package: { name: 'backdesk', version: expect.any(String) } });
    expect(body.role).toBe('admin');
    expect(body.role_name).toBeNull();
    expect(body.perm_ui).toEqual({
      visible_sections: ['data', 'dashboard', 'collaboration', 'settings'],
      visible_models: ['*'],
      visible_settings_sections: ['*']
    });
    expect(body.features.agent_store).toBe(true);

    expect(body.models.map(model => model.slug)).toEqual(['customers', 'orders', 'secrets']);
    const customers = body.models[0];
    expect(customers).toMatchObject({
      slug: 'customers',
      realname: 'Customer',
      idField: '_id',
      primaryKeys: ['_id'],
      singular_name: 'customers',
      plural_name: 'customers',
      // Guessed from the fields of the model, unless the `modelSettings` option says otherwise
      reference_fields: ['name'],
      list_view_fields: [],
      item_view_fields: [],
      fields: [],
      have_overview: false,
      actions: [],
      segments: [{ label: 'VIP', code: 'vip' }, { label: 'Pro plan', code: 'pro' }],
      relationships: [{ model_slug: 'orders', slug: 'orders_customer', ref_field: 'customer' }],
      perm_ui: { can_create: true, can_update: ['*'], can_delete: true, can_use_actions: ['*'], can_use_segments: ['*'] }
    });
    expect(customers.perm_token).toBeUndefined();
    expect(customers.options).toBeUndefined();
    expect(customers.properties[0]).toEqual({ path: '_id', type: expect.stringMatching(/^ObjectI[dD]$/) });
    expect(customers.properties.find(p => p.path === 'plan')).toMatchObject({ type: 'String', enum: ['free', 'pro'], default: 'free' });

    const orders = body.models[1];
    expect(orders.actions).toEqual([
      { label: 'Ship', code: 'ship', approval: 'required' },
      { label: 'Ping', code: 'ping', approval: 'none' }
    ]);
    expect(orders.properties.find(p => p.path === 'customer')).toMatchObject({ ref: 'Customer' });

    // The developer's options are applied to the permissions
    expect(body.models[2].perm_ui.can_delete).toBe(false);
  });
});

describe('CRUD on the Mongoose connector', () => {
  let createdId;

  test('list: pagination, ordering, search, filters, segment, populated references', async () => {
    const all = await owner.get('/admin/api/models/customers').query({ rows: 2, page: 1, order: JSON.stringify([['name', 'ASC']]) });
    expect(all.status).toBe(200);
    expect(all.body.count).toBe(3);
    expect(all.body.pagination).toEqual({ current: 1, count: 2, rows_per_page: 2 });
    expect(all.body.data.map(c => c.name)).toEqual(['Ada Lovelace', 'Alan Turing']);

    const search = await owner.get('/admin/api/models/customers').query({ search: 'grace' });
    expect(search.body.data.map(c => c.name)).toEqual(['Grace Hopper']);

    // A search is never a regular expression
    const regex = await owner.get('/admin/api/models/customers').query({ search: '.*' });
    expect(regex.body.data).toEqual([]);

    // Several values of a field in one filter; a single value or an empty list is refused by the API
    const oneOf = value => ({ filters: JSON.stringify({ operator: 'and', list: [{ field: 'status', operator: 'is_one_of', value }] }) });
    const several = await owner.get('/admin/api/models/orders').query(oneOf(['pending', 'shipped']));
    expect(several.body.data.map(o => o.reference).sort()).toEqual(['ORD-2', 'ORD-4']);
    expect((await owner.get('/admin/api/models/orders').query(oneOf('pending'))).status).toBe(400);
    expect((await owner.get('/admin/api/models/orders').query(oneOf([]))).status).toBe(400);

    // Between two values, a whole day on a date field, and a period: the orders were all created today
    const where = (field, operator, value) => ({ filters: JSON.stringify({ operator: 'and', list: [{ field, operator, value }] }) });
    const refs = async query => (await owner.get('/admin/api/models/orders').query(query)).body.data.map(o => o.reference).sort();
    expect(await refs(where('total', 'is_between', [30, 50]))).toEqual(['ORD-2', 'ORD-3']);
    const pad = number => String(number).padStart(2, '0');
    const now = new Date();
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    expect(await refs(where('created_at', 'is', today))).toHaveLength(4);
    expect(await refs(where('created_at', 'is_not', today))).toHaveLength(0);
    expect(await refs(where('created_at', 'is_between', [today, today]))).toHaveLength(4);
    expect(await refs(where('created_at', 'is_in_last_7_days'))).toHaveLength(4);
    expect(await refs(where('created_at', 'is_in_current_month'))).toHaveLength(4);
    expect((await owner.get('/admin/api/models/orders').query(where('total', 'is_between', [30]))).status).toBe(400);

    // The orders of "Ada Lovelace": found by the name the list shows for the customer
    const byReference = await owner.get('/admin/api/models/orders').query({ search: 'lovelace' });
    expect(byReference.body.data.map(o => o.reference).sort()).toEqual(['ORD-1', 'ORD-2']);
    expect(byReference.body.count).toBe(2);

    const filters = { operator: 'and', list: [{ field: 'credit', operator: 'is_greater_than', value: 50 }, { field: 'name', operator: 'starts_with', value: 'a' }] };
    const filtered = await owner.get('/admin/api/models/customers').query({ filters: JSON.stringify(filters) });
    expect(filtered.body.data.map(c => c.name)).toEqual(['Ada Lovelace']);

    const segment = await owner.get('/admin/api/models/customers').query({ segment: JSON.stringify({ type: 'code', data: 'pro' }) });
    expect(segment.body.data.map(c => c.name).sort()).toEqual(['Ada Lovelace', 'Grace Hopper']);

    const orders = await owner.get('/admin/api/models/orders')
      .query({ order: JSON.stringify([['reference', 'ASC']]) })
      .set('AM-Model-Fields', JSON.stringify(['reference', 'customer']))
      .set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }));
    expect(orders.body.data[0]).toEqual({
      _id: String(db.orders[0]._id),
      reference: 'ORD-1',
      customer: { type: 'ref', id: String(db.customers[0]._id), label: 'Ada Lovelace' }
    });
  });

  test('malformed or hostile query parameters are refused', async () => {
    expect((await owner.get('/admin/api/models/customers').query({ filters: '{not json' })).status).toBe(400);
    expect((await owner.get('/admin/api/models/customers').set('AM-Model-Fields', '{not json')).status).toBe(400);

    const hostile = [
      { operator: 'and', list: [{ field: '$where', operator: 'is', value: 'sleep(1000)' }] },
      { operator: 'and', list: [{ field: 'name', operator: 'is', value: { $ne: null } }] },
      { operator: '$nor', list: [] },
      { operator: 'and', list: [{ field: 'name', operator: '$regex', value: 'a' }] },
      { operator: 'and', list: [{ field: 'name', operator: 'contains', value: 'a'.repeat(501) }] },
      { operator: 'and', list: 'nope' }
    ];
    for (const filters of hostile) {
      const res = await owner.get('/admin/api/models/customers').query({ filters: JSON.stringify(filters) });
      expect(res.status).toBe(400);
    }

    // Regular expression characters in a filter value are escaped
    const filters = { operator: 'and', list: [{ field: 'name', operator: 'contains', value: '(a+)+$' }] };
    const res = await owner.get('/admin/api/models/customers').query({ filters: JSON.stringify(filters) });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);

    expect((await owner.get('/admin/api/models/unknown')).status).toBe(403);
  });

  test('create, read, update, delete + the audit trail written by the server', async () => {
    const create = await owner.post('/admin/api/models/customers/create').set(XHR).send({ data: { name: 'Linus Torvalds', email: 'linus@example.com' } });
    expect(create.status).toBe(200);
    createdId = create.body.data.id;
    expect(createdId).toMatch(/^[a-f0-9]{24}$/);

    const invalid = await owner.post('/admin/api/models/customers/create').set(XHR).send({ data: { email: 'noname@example.com' } });
    expect(invalid.status).toBe(403);
    expect(invalid.body.error_details).toEqual([{ field: 'name', message: expect.any(String) }]);

    const one = await owner.get(`/admin/api/models/customers/${createdId}`);
    expect(one.status).toBe(200);
    expect(one.body.data).toMatchObject({ _id: createdId, name: 'Linus Torvalds', plan: 'free', credit: 0 });

    const update = await owner.put(`/admin/api/models/customers/${createdId}`).set(XHR).send({ data: { plan: 'pro', credit: 5 } });
    expect(update.status).toBe(200);
    expect(update.body).toEqual({ data: { plan: 'pro', credit: 5 } });
    expect((await db.Customer.findById(createdId).lean()).plan).toBe('pro');

    // The body is a list of fields, never a MongoDB update document
    const operator = await owner.put(`/admin/api/models/customers/${createdId}`).set(XHR).send({ data: { $unset: { name: 1 } } });
    expect(operator.status).toBe(403);
    expect((await db.Customer.findById(createdId).lean()).name).toBe('Linus Torvalds');

    // Validation of the schema applies
    const badEnum = await owner.put(`/admin/api/models/customers/${createdId}`).set(XHR).send({ data: { plan: 'platinum' } });
    expect(badEnum.status).toBe(403);

    // An empty update changes nothing and is not audited
    expect((await owner.put(`/admin/api/models/customers/${createdId}`).set(XHR).send({ data: {} })).body).toEqual({});

    let activities = await feedTypes({ model: 'customers', model_item_id: createdId });
    expect(activities.map(a => a.type)).toEqual(['update', 'create']);
    expect(activities[0]).toMatchObject({
      type: 'update',
      model_slug: 'customers',
      item_ids: [createdId],
      fields: ['plan', 'credit'],
      user_id: { firstname: 'Olive', lastname: 'Owner', thumbnail: null },
      comments: [],
      reactions: []
    });
    expect(activities[0]._id).toBeTruthy();
    expect(activities[0].created_date).toBeTruthy();

    const del = await owner.delete('/admin/api/models/customers').set(XHR).send({ ids: [createdId] });
    expect(del.status).toBe(200);
    expect(del.body).toEqual({ deletedCount: 1 });
    expect(await db.Customer.findById(createdId)).toBeNull();

    // Deleting nothing is not audited
    await owner.delete('/admin/api/models/customers').set(XHR).send({ ids: [createdId] });

    activities = await feedTypes({ model: 'customers', model_item_id: createdId });
    expect(activities.map(a => a.type)).toEqual(['delete', 'update', 'create']);

    // The developer's options win over the role: secrets cannot be deleted, even by the owner
    const secret = await db.Secret.findOne().lean();
    const forbidden = await owner.delete('/admin/api/models/secrets').set(XHR).send({ ids: [String(secret._id)] });
    expect(forbidden.status).toBe(403);
    expect(await db.Secret.countDocuments()).toBe(1);
  });

  test('a browser cannot forge audit entries', async () => {
    const before = (await feedTypes({ section: 'data' })).length;
    const forged = await owner.post('/admin/api/app/feed').set(XHR).send({ type: 'delete', model_slug: 'orders', item_ids: ['x'] });
    expect(forged.status).toBe(200);
    expect((await feedTypes({ section: 'data' })).length).toBe(before);
  });

  test('actions: matching list, execution, audit entry', async () => {
    const paid = String(db.orders[0]._id);
    const pending = String(db.orders[1]._id);

    const list = await owner.get('/admin/api/models/orders/actions').query({ ids: paid, target: 'item' });
    expect(list.body.list.map(a => a.code || a.type)).toEqual(['ship', 'ping', 'separator', 'delete']);
    expect(JSON.stringify(list.body)).not.toContain('handler');

    // The filter of the action hides it for a pending order (and the shared config is not polluted)
    const hidden = await owner.get('/admin/api/models/orders/actions').query({ ids: pending, target: 'item' });
    expect(hidden.body.list.map(a => a.code || a.type)).toEqual(['ping', 'separator', 'delete']);
    const again = await owner.get('/admin/api/models/orders/actions').query({ ids: paid, target: 'item' });
    expect(again.body.list.map(a => a.code || a.type)).toEqual(['ship', 'ping', 'separator', 'delete']);

    const run = await owner.post('/admin/api/models/orders/actions/ship').set(XHR).send({ item_ids: [paid] });
    expect(run.status).toBe(200);
    expect(run.body).toEqual({ message: 'Shipped', reload: true });
    expect((await db.Order.findById(paid).lean()).status).toBe('shipped');
    expect(db.shipped[0].user.email).toBe('owner@example.com');

    // A failing action answers 403 and leaves no audit entry
    const fail = await owner.post('/admin/api/models/orders/actions/ship').set(XHR).send({ item_ids: [pending] });
    expect(fail.status).toBe(403);
    expect(fail.body).toEqual({ message: 'Nothing to ship' });

    expect((await owner.post('/admin/api/models/orders/actions/nope').set(XHR).send({ item_ids: [paid] })).status).toBe(403);

    const activities = await feedTypes({ model: 'orders' });
    expect(activities).toHaveLength(1);
    expect(activities[0]).toMatchObject({ type: 'action', action_code: 'ship', item_ids: [paid], model_slug: 'orders' });
  });

  test('refs, autocomplete, export', async () => {
    const ids = [String(db.customers[0]._id), String(db.customers[1]._id)];
    const refs = await owner.get('/admin/api/models/customers/refs').query({ ids }).set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }));
    expect(refs.body.data).toEqual([{ value: ids[0], label: 'Ada Lovelace' }, { value: ids[1], label: 'Alan Turing' }]);

    const auto = await owner.get('/admin/api/models/customers/autocomplete').query({ s: 'ala' }).set('AM-Ref-Fields', JSON.stringify({ customers: 'name' }));
    expect(auto.body.data).toEqual([{ label: 'Alan Turing', value: ids[1] }]);

    const csv = await owner.post('/admin/api/models/customers/export_csv').set(XHR).send({ data: { ids } });
    expect(csv.body).toMatchObject({ action: 'download', filename: 'export-customers.csv' });
    expect(csv.body.data.split('\n')).toHaveLength(3);
    expect(csv.body.data).toContain('"Ada Lovelace"');

    // A whole list, as it is filtered, searched and cut by a segment: no id to give
    const exportAll = data => owner.post('/admin/api/models/customers/export_csv').set(XHR).send({ data: { all: true, ...data } });
    const everything = await exportAll({});
    expect(everything.body).toMatchObject({ action: 'download', count: 3, truncated: false });
    const filtered = await exportAll({ filters: { operator: 'and', list: [{ field: 'plan', operator: 'is', value: 'pro' }] } });
    expect(filtered.body.count).toBe(2);
    expect(filtered.body.data).toContain('"Ada Lovelace"');
    expect(filtered.body.data).not.toContain('"Alan Turing"');
    expect((await exportAll({ search: 'grace' })).body.count).toBe(1);
    expect((await exportAll({ segment: 'vip' })).body.count).toBe(1);
    // Through a reference, like the list: the orders of Ada Lovelace
    const orders = await owner.post('/admin/api/models/orders/export_csv').set(XHR).send({ data: { all: true, search: 'lovelace', fields: ['reference', 'customer'] } });
    expect(orders.body.count).toBe(2);
    expect((await exportAll({ filters: { operator: 'and', list: [{ field: '$where', operator: 'is', value: '1' }] } })).status).toBe(400);
    expect((await exportAll({ search: 'nobody-has-this-name' })).status).toBe(403);

    // Formulas are neutralized, not the negative amounts Postgres and MySQL give as strings
    const { neutralize } = require('../src/data/export');
    expect(neutralize('=HYPERLINK("http://evil")')).toBe('\'=HYPERLINK("http://evil")');
    expect(neutralize('-1+cmd')).toBe('\'-1+cmd');
    expect(neutralize('-45.50')).toBe('-45.50');

    // The declarative chart queries are gone: a chart is a function of the host app
    expect((await owner.post('/admin/api/query').set(XHR).send({ data: { type: 'single_value', model: 'orders' } })).status).toBe(404);
    expect((await owner.post('/admin/api/charts/anything').set(XHR).send({})).status).toBe(404);
  });
});

describe('app API on MongoDB', () => {
  test('the name, the settings of the models and the dashboards only come from the code', async () => {
    expect((await request(app).get('/admin/api/auth/status')).body.app).toEqual({ name: 'Shop', thumbnail: null });
    expect((await owner.get('/admin/api/app/dashboards')).body).toEqual({ dashboards: [] });
    expect((await owner.get('/admin/api/app/dashboards/nope')).status).toBe(404);
    expect((await owner.get('/admin/api/app/grid/model_overview/customers')).body).toEqual({ blocks: [] });
    expect((await owner.get('/admin/api/app/grid/dashboard/nope')).body).toEqual({ blocks: [] });

    // No editor: the endpoints that wrote them are gone
    const block = { _id: 'aaaaaaaaaaaaaaaaaaaaaaa1', type: 'chart', data: { title: 'Orders', chart_type: 'single_value', chart_model: 'orders' } };
    for (const call of [
      owner.get('/admin/api/app/settings'),
      owner.put('/admin/api/app/settings').set(XHR).send({ name: 'Shop HQ' }),
      owner.get('/admin/api/app/model_settings/customers'),
      owner.put('/admin/api/app/model_settings/customers').set(XHR).send({ singular_name: 'Customer' }),
      owner.put('/admin/api/app/model_settings/customers/field/credit').set(XHR).send({ display_name: 'Credit' }),
      owner.post('/admin/api/app/dashboards').set(XHR).send({ name: 'Sales' }),
      owner.put('/admin/api/app/dashboards').set(XHR).send({ data: [] }),
      owner.delete('/admin/api/app/dashboards/sales').set(XHR),
      owner.put('/admin/api/app/grid/model_overview/customers').set(XHR).send({ grids: [block] }),
      owner.post('/admin/api/app/blocks/nope/query').set(XHR).send({})
    ]) {
      expect((await call).status).toBe(404);
    }
    // Nothing of it is ever stored
    for (const type of ['model_settings', 'dashboard', 'grid_item']) {
      expect(await admin.backdesk.store.count(type, {})).toBe(0);
    }
  });

  test('conversations: thread, mention, comment, reactions, updates, deletion', async () => {
    const itemId = String(db.customers[0]._id);
    const mia = await login(app, MIA);
    const miaId = (await mia.get('/admin/api/app/bootstrap')).body.user._id;

    const thread = await owner.post('/admin/api/app/feed').set(XHR).send({
      type: 'thread',
      model_slug: 'customers',
      item_ids: [itemId],
      thread_content: `Can you check this one @[Mia Member](${miaId}) ?`,
      mentioned_users: [miaId, miaId, 'not-a-user']
    });
    expect(thread.status).toBe(200);
    const activityId = thread.body.activity._id;
    expect(thread.body.activity).toMatchObject({ type: 'thread', mentioned_users: [miaId], user_id: { firstname: 'Olive' } });

    // Mia is notified
    expect((await mia.get('/admin/api/app/feed_updates')).body.count).toMatchObject({ updates: 1, mentions: 1, discussions: 1 });
    const updates = await mia.get('/admin/api/app/feed').query({ section: 'updates' });
    expect(updates.body.activities.map(a => a._id)).toEqual([activityId]);
    expect((await mia.get('/admin/api/app/feed').query({ section: 'mentions' })).body.activities).toHaveLength(1);
    // Seeing the mentions resets their counter
    expect((await mia.get('/admin/api/app/feed_updates')).body.count.mentions).toBe(0);

    expect((await mia.post('/admin/api/app/mark_activity_as_read').set(XHR).send({ activity_id: activityId })).status).toBe(200);
    expect((await mia.get('/admin/api/app/feed_updates')).body.count.updates).toBe(0);

    // Comment: the author of the thread gets an update
    const comment = await mia.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'comment', comment: 'On it' } });
    expect(comment.status).toBe(200);
    expect(comment.body.comment).toMatchObject({ comment: 'On it', user_id: { _id: miaId, firstname: 'Mia' }, reactions: [] });
    const commentId = comment.body.comment._id;
    expect((await owner.get('/admin/api/app/feed_updates')).body.count.updates).toBe(1);

    // Reactions (one per user and emoji)
    await owner.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'add-reaction', reaction: { emoji_code: 'thumbsup' } } });
    await owner.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'add-reaction', reaction: { emoji_code: 'thumbsup' } } });
    await owner.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'add-comment-reaction', comment_id: commentId, reaction: { emoji_code: 'eyes' } } });
    // Mia cannot remove the reaction of the owner
    await mia.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'remove-reaction', reaction: { emoji_code: 'thumbsup' } } });

    let item = (await owner.get('/admin/api/app/feed').query({ model: 'customers', model_item_id: itemId, section: 'discussions' })).body.activities[0];
    expect(item.reactions).toHaveLength(1);
    expect(item.reactions[0]).toMatchObject({ emoji_code: 'thumbsup' });
    expect(item.comments).toHaveLength(1);
    expect(item.comments[0].reactions).toHaveLength(1);
    expect(item.comments[0].user_id).toMatchObject({ firstname: 'Mia', lastname: 'Member' });

    // Only the author deletes a comment / a conversation
    expect((await owner.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'delete-comment', comment_id: commentId } })).status).toBe(403);
    expect((await mia.delete(`/admin/api/app/feed/${activityId}`).set(XHR)).status).toBe(403);
    expect((await mia.put(`/admin/api/app/feed/${activityId}`).set(XHR).send({ data: { type: 'delete-comment', comment_id: commentId } })).status).toBe(200);
    expect((await owner.delete(`/admin/api/app/feed/${activityId}`).set(XHR)).status).toBe(200);
    expect((await owner.get('/admin/api/app/feed').query({ section: 'discussions' })).body.activities).toEqual([]);
    expect((await owner.get('/admin/api/app/feed_updates')).body.count.updates).toBe(0);

    // An audit entry is not a conversation: nobody deletes it
    const audit = (await owner.get('/admin/api/app/feed').query({ section: 'data' })).body.activities[0];
    expect((await owner.delete(`/admin/api/app/feed/${audit._id}`).set(XHR)).status).toBe(403);
  });
});

describe('routing', () => {
  test('unknown API routes answer JSON 404, never the UI; /mcp is never swallowed', async () => {
    const api = await owner.get('/admin/api/nope/nope');
    expect(api.status).toBe(404);
    expect(api.headers['content-type']).toMatch(/json/);
    expect(api.body.code).toBe('not_found');

    const post = await request(app).post('/admin/api/nope').set(XHR).send({});
    expect(post.status).toBe(404);
    expect(post.headers['content-type']).toMatch(/json/);

    const mcp = await request(app).get('/admin/mcp/anything');
    expect(mcp.headers['content-type']).toMatch(/json/);

    const badJson = await request(app).post('/admin/api/auth/login').set(XHR).set('Content-Type', 'application/json').send('{nope');
    expect(badJson.status).toBe(400);
    expect(badJson.body.code).toBe('invalid_json');
  });

  test('the UI: SPA fallback with the injected config, hardened headers, 404 for missing assets', async () => {
    for (const path of ['/admin', '/admin/', '/admin/data/customers', '/admin/login?next=abc']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/html/);
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['content-security-policy']).toMatch(/script-src 'self' 'nonce-/);
    }

    const missing = await request(app).get('/admin/assets/missing-abc123.js');
    expect(missing.status).toBe(404);
    expect(missing.text).not.toMatch(/<html/i);
    // A record id may contain a dot: such a path is a route of the app, not a missing file
    expect((await request(app).get('/admin/data/customers/john.doe')).headers['content-type']).toMatch(/text\/html/);
    expect((await request(app).post('/admin/somewhere')).status).toBe(404);
  });

  test('index.html is rewritten for the mount path and the config is escaped', () => {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const express = require('express');
    const uiDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backdesk-ui-'));
    fs.mkdirSync(path.join(uiDir, 'assets'));
    fs.writeFileSync(path.join(uiDir, 'assets', 'index-abc.js'), 'console.log(1)');
    fs.writeFileSync(path.join(uiDir, 'index.html'), '<!doctype html><html><head><script>var a = 1;</script><script type="module" src="./assets/index-abc.js"></script><link rel="stylesheet" href="./assets/index-abc.css"></head><body><div id="root"></div></body></html>');

    const ui = express();
    ui.use('/back</script>office', (req, res, next) => {
      req.bdMount = req.baseUrl;
      next();
    }, require('../src/ui')({ uiDir }));
    ui.use('/admin', (req, res, next) => {
      req.bdMount = req.baseUrl;
      next();
    }, require('../src/ui')({ uiDir }));

    return Promise.all([
      request(ui).get('/admin/users/42').then(res => {
        expect(res.status).toBe(200);
        const nonce = res.headers['content-security-policy'].match(/'nonce-([^']+)'/)[1];
        expect(res.text).toContain(`<script nonce="${nonce}" type="module" src="/admin/assets/index-abc.js"></script>`);
        expect(res.text).toContain('href="/admin/assets/index-abc.css"');
        expect(res.text).toContain(`<script nonce="${nonce}">window.__BACKDESK__ = {"base":"/admin","api":"/admin/api"}</script></head>`);
        expect(res.text).toContain(`<script nonce="${nonce}">var a = 1;</script>`);
        expect(res.headers['cache-control']).toBe('no-cache');
      }),
      request(ui).get('/admin/assets/index-abc.js').then(res => {
        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable');
      }),
      request(ui).get('/admin/index.html').then(res => {
        expect(res.text).toContain('window.__BACKDESK__');
      }),
      request(ui).get('/back%3C%2Fscript%3Eoffice/x').then(res => {
        // A hostile mount path cannot break out of the script element nor of the attributes
        if (res.status === 200) {
          expect(res.text).not.toMatch(/<\/script>office/);
        }
      })
    ]);
  });
});
