const fixtures = require('./fixtures');
const { XHR, hasPrivateKey, issueLicense, createApp, setupOwner, request } = require('./helpers');

const describeWithKey = hasPrivateKey ? describe : describe.skip;

describeWithKey('MCP server and agent keys', () => {
  let db;
  let app;
  let admin;
  let owner;
  let token;
  let keyId;

  const rpc = (body, bearer = token) => {
    const req = request(app).post('/admin/mcp').set('Content-Type', 'application/json');
    if (bearer) {
      req.set('Authorization', `Bearer ${bearer}`);
    }
    return req.send(body);
  };

  const callTool = async (name, args, bearer = token) => {
    const res = await rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, bearer);
    expect(res.status).toBe(200);
    return { isError: res.body.result.isError === true, data: JSON.parse(res.body.result.content[0].text) };
  };

  beforeAll(async () => {
    db = await fixtures.start();
    ({ app, admin } = createApp({
      models: db.models,
      license: issueLicense(),
      dashboards: [{
        name: 'Sales',
        blocks: [
          { type: 'number', title: 'Revenue', query: async ({ agent }) => (agent ? 200 : 0) },
          { type: 'line', title: 'Orders', timeframes: true, query: ({ timeframe }) => [{ key: timeframe, value: 4 }] },
          { type: 'list', title: 'Paid', model: 'orders' }
        ]
      }]
    }));
    owner = await setupOwner(app, admin);

    const created = await owner.post('/admin/api/app/agents').set(XHR).send({
      agent: { name: 'Claude', models: ['orders', 'customers', 'nope'], can_write: true, expires_in_days: 30 }
    });
    expect(created.status).toBe(200);
    token = created.body.token;
    keyId = created.body.agent._id;
  });

  afterAll(async () => {
    await db.stop();
  });

  test('the key is opaque, returned once, and only its hash is stored', async () => {
    expect(token).toMatch(/^bd_agent_[A-Za-z0-9_-]{40,}$/);

    const list = await owner.get('/admin/api/app/agents');
    expect(list.body.agents).toHaveLength(1);
    expect(list.body.agents[0]).toMatchObject({
      _id: keyId,
      name: 'Claude',
      models: ['orders', 'customers'],
      can_write: true,
      last_used_at: null,
      created_by: { firstname: 'Olive', lastname: 'Owner' }
    });
    expect(list.body.agents[0].expires_at).toBeTruthy();
    expect(JSON.stringify(list.body)).not.toContain(token);
    expect(JSON.stringify(list.body)).not.toContain('token_hash');
    expect(JSON.stringify(await admin.backdesk.store.find('agent_key', {}))).not.toContain(token);
  });

  test('authentication: missing, malformed, unknown, expired', async () => {
    expect((await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' }, null)).status).toBe(401);
    expect((await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' }, 'nope')).body.reason).toBe('invalid_token');
    expect((await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' }, `bd_agent_${'A'.repeat(43)}`)).status).toBe(401);
    // A session cookie is not an agent key
    expect((await owner.post('/admin/mcp').send({ jsonrpc: '2.0', id: 1, method: 'ping' })).status).toBe(401);

    const short = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Old', models: ['*'], expires_in_days: 1 } });
    await admin.backdesk.store.update('agent_key', short.body.agent._id, { expires_at: new Date(Date.now() - 1000).toISOString() });
    const expired = await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' }, short.body.token);
    expect(expired.status).toBe(401);
    expect(expired.body.reason).toBe('expired_token');
    await owner.delete(`/admin/api/app/agents/${short.body.agent._id}`).set(XHR);
  });

  test('protocol: initialize, tools/list, notifications, GET', async () => {
    const init = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
    expect(init.body.result).toMatchObject({ protocolVersion: '2025-03-26', serverInfo: { name: 'backdesk' } });

    const tools = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    expect(tools.body.result.tools.map(tool => tool.name)).toEqual(['list_models', 'describe_model', 'query_records', 'get_record', 'aggregate', 'mongo_aggregate', 'list_charts', 'run_chart', 'run_action', 'get_action_request']);

    expect((await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' })).status).toBe(202);
    expect((await request(app).get('/admin/mcp').set('Authorization', `Bearer ${token}`)).status).toBe(405);
    expect((await rpc('{nope')).status).toBe(400);
  });

  test('read tools are limited to the models of the key', async () => {
    const models = await callTool('list_models', {});
    expect(models.data.models.map(model => model.slug)).toEqual(['customers', 'orders']);

    const described = await callTool('describe_model', { model: 'orders' });
    expect(described.data.actions).toEqual([{ code: 'ship', label: 'Ship', approval: 'required' }, { code: 'ping', label: 'Ping', approval: 'none' }]);

    const query = await callTool('query_records', { model: 'customers', filters: { operator: 'and', list: [{ field: 'plan', operator: 'is', value: 'pro' }] }, order: [['name', 'ASC']] });
    expect(query.data.list.map(c => c.name)).toEqual(['Ada Lovelace', 'Grace Hopper']);
    expect(query.data.count).toBe(2);

    const record = await callTool('get_record', { model: 'customers', id: String(db.customers[1]._id) });
    expect(record.data.item.name).toBe('Alan Turing');

    const forbidden = await callTool('query_records', { model: 'secrets' });
    expect(forbidden.isError).toBe(true);
    expect(forbidden.data.error).toBe('not_authorized');
    // One query on the database instead of paging through the records
    expect((await callTool('aggregate', { model: 'orders' })).data.result).toBe(4);
    expect((await callTool('aggregate', { model: 'orders', operation: 'sum', field: 'total' })).data.result).toBe(200);
    expect((await callTool('aggregate', { model: 'orders', operation: 'max', field: 'total' })).data.result).toBe(100);
    const paid = { operator: 'and', list: [{ field: 'status', operator: 'is', value: 'paid' }] };
    expect((await callTool('aggregate', { model: 'orders', operation: 'avg', field: 'total', filters: paid })).data.result).toBe(65);
    const byStatus = await callTool('aggregate', { model: 'orders', operation: 'sum', field: 'total', group_by: 'status' });
    expect(byStatus.data.result).toEqual([{ key: 'paid', value: 130 }, { key: 'pending', value: 50 }, { key: 'shipped', value: 20 }]);
    // Scoped like the other tools, and nothing but fields of the model
    expect((await callTool('aggregate', { model: 'secrets' })).data.error).toBe('not_authorized');
    expect((await callTool('aggregate', { model: 'orders', operation: 'sum', field: '$$ROOT' })).data.error).toBe('invalid_params');
    expect((await callTool('aggregate', { model: 'orders', group_by: '$where' })).data.error).toBe('invalid_params');
    expect((await callTool('aggregate', { model: 'orders', operation: 'sum' })).data.error).toBe('invalid_params');

    // The charts are free queries of the developers: not for a key limited to some models
    expect((await callTool('list_charts', {})).data.error).toBe('not_authorized');
    expect((await callTool('run_chart', { id: 'nope' })).data.error).toBe('not_authorized');

    const hostile = await callTool('query_records', { model: 'customers', filters: { operator: 'and', list: [{ field: '$where', operator: 'is', value: '1' }] } });
    expect(hostile.isError).toBe(true);
    expect(hostile.data.error).toBe('invalid_params');
  });

  test('the charts of the dashboards, for a key with access to every model', async () => {
    const full = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Analyst', models: ['*'] } });
    const charts = await callTool('list_charts', {}, full.body.token);
    expect(charts.data.charts.map(({ id, ...chart }) => chart)).toEqual([
      { dashboard: 'Sales', title: 'Revenue', type: 'number', returns: 'a number' },
      { dashboard: 'Sales', title: 'Orders', type: 'line', returns: expect.stringContaining('[{ key, value }]') }
    ]);

    const [revenue, orders] = charts.data.charts;
    expect((await callTool('run_chart', { id: revenue.id }, full.body.token)).data).toEqual({ type: 'number', chart: { data: 200 } });
    const weekly = await callTool('run_chart', { id: orders.id, timeframe: 'week' }, full.body.token);
    expect(weekly.data.chart.data).toEqual([{ key: 'week', value: 4 }]);
    expect((await callTool('run_chart', { id: 'nope' }, full.body.token)).data.error).toBe('invalid_params');
    await owner.delete(`/admin/api/app/agents/${full.body.agent._id}`).set(XHR);
  });

  test('free read-only queries: only for a key that allows them, and nothing that writes', async () => {
    // Not the key of the other tests, not even a key with every model: it must be asked for
    const everything = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'All', models: ['*'] } });
    const pipeline = [{ $group: { _id: '$status', total: { $sum: '$total' } } }, { $sort: { total: -1 } }];
    expect((await callTool('mongo_aggregate', { model: 'orders', pipeline })).data.error).toBe('not_authorized');
    expect((await callTool('mongo_aggregate', { model: 'orders', pipeline }, everything.body.token)).data.error).toBe('not_authorized');
    // A key limited to some models cannot get them
    const scoped = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Scoped', models: ['orders'], can_query: true } });
    expect(scoped.status).toBe(400);

    const free = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Analyst', models: ['*'], can_query: true } });
    expect(free.body.agent.can_query).toBe(true);
    const run = (model, stages) => callTool('mongo_aggregate', { model, pipeline: stages }, free.body.token);

    expect((await run('orders', pipeline)).data).toEqual({
      rows: [{ _id: 'paid', total: 130 }, { _id: 'pending', total: 50 }, { _id: 'shipped', total: 20 }],
      count: 3,
      truncated: false
    });

    // A join across collections, with an id and a date written in JSON
    const models = await callTool('list_models', {}, free.body.token);
    const customersCollection = models.data.models.find(model => model.slug === 'customers').collection;
    const joined = await run('orders', [
      { $match: { customer: { $oid: String(db.customers[0]._id) }, created_at: { $gte: { $date: '2000-01-01T00:00:00Z' } } } },
      { $lookup: { from: customersCollection, localField: 'customer', foreignField: '_id', as: 'who' } },
      { $group: { _id: { $first: '$who.name' }, orders: { $sum: 1 }, total: { $sum: '$total' } } }
    ]);
    expect(joined.data.rows).toEqual([{ _id: 'Ada Lovelace', orders: 2, total: 150 }]);

    // Read-only: whatever writes or runs code is refused, wherever it is
    for (const stages of [
      [{ $out: 'stolen' }],
      [{ $match: {} }, { $merge: { into: 'orders' } }],
      [{ $match: { $where: 'sleep(1000) || true' } }],
      [{ $lookup: { from: customersCollection, pipeline: [{ $out: 'stolen' }], as: 'x' } }],
      [{ $addFields: { x: { $function: { body: 'function() { return 1 }', args: [], lang: 'js' } } } }],
      [{ $match: {}, $limit: 1 }],
      []
    ]) {
      const refused = await run('orders', stages);
      expect(refused.isError).toBe(true);
      expect(['query_failed', 'invalid_params']).toContain(refused.data.error);
    }
    expect(await db.Order.countDocuments()).toBe(4);
    expect((await run('ghosts', pipeline)).data.error).toBe('unknown_model');

    // The whole query is in the logs
    const logs = await owner.get('/admin/api/agent_logs').query({ key_id: free.body.agent._id, limit: 500 });
    expect(logs.body.list.some(log => log.tool === 'mongo_aggregate' && String(log.params).includes('$group'))).toBe(true);
    for (const key of [everything, free]) {
      await owner.delete(`/admin/api/app/agents/${key.body.agent._id}`).set(XHR);
    }
  });

  test('an action waits for a human approval, then runs once', async () => {
    const paid = String(db.orders[0]._id);
    const proposal = await callTool('run_action', { model: 'orders', action_code: 'ship', item_ids: [paid] });
    expect(proposal.data.status).toBe('pending');
    const requestId = proposal.data.request_id;
    expect((await db.Order.findById(paid).lean()).status).toBe('paid');

    expect((await callTool('get_action_request', { request_id: requestId })).data.request.status).toBe('pending');

    const pending = await owner.get('/admin/api/agent_requests').query({ status: 'pending' });
    expect(pending.body.agent_store).toBe(true);
    expect(pending.body.list).toHaveLength(1);
    expect(pending.body.list[0]).toMatchObject({ _id: requestId, model: 'orders', action_code: 'ship', action_label: 'Ship', item_ids: [paid], agent: { key_id: keyId, name: 'Claude' }, status: 'pending' });
    // Whoever approves sees what the action is about: the name of the record, not only its id
    expect(pending.body.list[0].items).toEqual([{ id: paid, label: 'ORD-1' }]);

    // The wrong model in the URL does not find the request
    expect((await owner.post(`/admin/api/models/customers/agent_requests/${requestId}/approve`).set(XHR).send({})).status).toBe(404);

    // `decided_by` comes from the session, whatever the body says
    const approve = await owner.post(`/admin/api/models/orders/agent_requests/${requestId}/approve`).set(XHR).send({ decided_by: { user_id: 'someone-else', name: 'Mallory' } });
    expect(approve.status).toBe(200);
    expect(approve.body.request).toMatchObject({ status: 'executed', result: { message: 'Shipped', reload: true }, decided_by: { name: 'Olive Owner' } });
    expect((await db.Order.findById(paid).lean()).status).toBe('shipped');
    expect(db.shipped[db.shipped.length - 1].agent).toMatchObject({ key_id: keyId, name: 'Claude', request_id: requestId });

    expect((await owner.post(`/admin/api/models/orders/agent_requests/${requestId}/approve`).set(XHR).send({})).status).toBe(409);
    expect((await callTool('get_action_request', { request_id: requestId })).data.request.status).toBe('executed');

    // Audit trail: the approver, with the agent
    const feed = (await owner.get('/admin/api/app/feed').query({ model: 'orders' })).body.activities;
    expect(feed[0]).toMatchObject({ type: 'action', action_code: 'ship', item_ids: [paid], agent: { key_id: keyId, name: 'Claude' }, user_id: { firstname: 'Olive' } });

    // Reject
    const other = await callTool('run_action', { model: 'orders', action_code: 'ship', item_ids: [String(db.orders[2]._id)] });
    const reject = await owner.post(`/admin/api/models/orders/agent_requests/${other.data.request_id}/reject`).set(XHR).send({ reason: 'Not now' });
    expect(reject.body.request).toMatchObject({ status: 'rejected', reason: 'Not now' });
    expect((await db.Order.findById(db.orders[2]._id).lean()).status).toBe('paid');
  });

  test('`approval: none` actions run at once and are audited as the agent', async () => {
    const id = String(db.orders[3]._id);
    const run = await callTool('run_action', { model: 'orders', action_code: 'ping', item_ids: [id] });
    expect(run.data).toEqual({ status: 'executed', result: { message: 'pong' } });

    const feed = (await owner.get('/admin/api/app/feed').query({ model: 'orders', model_item_id: id })).body.activities;
    expect(feed[0]).toMatchObject({ type: 'action', action_code: 'ping', user_id: { firstname: 'Claude', is_agent: true } });
  });

  test('a read-only key (can_write: false) cannot propose actions', async () => {
    const readonly = await owner.post('/admin/api/app/agents').set(XHR).send({ agent: { name: 'Reader', models: ['*'], can_write: false, expires_in_days: null } });
    expect(readonly.body.agent.expires_at).toBeNull();
    const run = await callTool('run_action', { model: 'orders', action_code: 'ping', item_ids: [String(db.orders[3]._id)] }, readonly.body.token);
    expect(run.isError).toBe(true);
    expect(run.data.error).toBe('not_authorized');
    expect((await callTool('query_records', { model: 'secrets' }, readonly.body.token)).isError).toBe(false);
  });

  test('every call is logged; revoking a key is immediate', async () => {
    const logs = await owner.get('/admin/api/agent_logs').query({ key_id: keyId, limit: 500 });
    expect(logs.body.list.length).toBeGreaterThan(8);
    expect(logs.body.list[0]).toMatchObject({ agent: { key_id: keyId, name: 'Claude' }, tool: expect.any(String), success: expect.any(Boolean) });
    expect(logs.body.list.some(log => log.success === false && /not_authorized/.test(log.error))).toBe(true);

    const used = (await owner.get('/admin/api/app/agents')).body.agents.find(agent => agent._id === keyId);
    expect(used.last_used_at).toBeTruthy();

    expect((await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' })).status).toBe(200);
    expect((await owner.delete(`/admin/api/app/agents/${keyId}`).set(XHR)).status).toBe(200);
    const revoked = await rpc({ jsonrpc: '2.0', id: 1, method: 'ping' });
    expect(revoked.status).toBe(401);
    expect(revoked.body.reason).toBe('invalid_token');
  });
});
