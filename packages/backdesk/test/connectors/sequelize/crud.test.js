const { createContext, invoke } = require('./setup');

let ctx;

beforeEach(async () => {
  ctx = await createContext();
});

afterEach(async () => {
  await ctx.sequelize.close();
});

describe('get one', () => {
  const getOne = (model, id, headers = {}) => invoke(ctx.api.modelGetOne, { params: { model, id }, headers });

  it('returns an item with all its fields', async () => {
    const response = await getOne('customers', '3');
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      id: 3,
      name: 'Initech',
      email: 'contact@initech.com',
      plan: 'free',
      mrr: 0,
      isVerified: false,
      signupDate: '2024-02-25T23:30:00.000Z',
      trialEndsOn: '2024-03-10',
      notes: '',
      metadata: null,
      lat: 40.71,
      lng: -74.01,
      displayName: 'Initech (free)'
    });
  });

  it('returns the requested fields and the references as links', async () => {
    const response = await getOne('invoices', '3', {
      'am-model-fields': ['number', 'customerId', 'unknown'],
      'am-ref-fields': { customers: 'name' }
    });
    expect(response.body.data).toEqual({
      id: 3,
      number: 'INV-003',
      customerId: { type: 'ref', id: 2, label: 'Globex' }
    });
  });

  it('returns an item by its composite id', async () => {
    const response = await getOne('memberships', '3|a%20b%2Fc');
    expect(response.body.data).toEqual({
      customerId: { type: 'ref', id: 3, label: '3' },
      code: 'a b/c',
      label: 'Special characters',
      amCompositeId: '3|a%20b%2Fc'
    });
  });

  it('answers 403 for an unknown item, an unknown model or an invalid id', async () => {
    expect(await getOne('customers', '999')).toEqual({ status: 403, body: { message: 'Item not found' } });
    expect(await getOne('unknown', '1')).toEqual({ status: 403, body: { message: 'Invalid request' } });
    expect(await getOne('memberships', '1')).toEqual({ status: 403, body: { message: 'Invalid composite key' } });
    expect((await getOne('customers', '1 OR 1=1')).status).toBe(403);
    expect((await getOne('customers', { id: 1 })).status).toBe(403);
  });
});

describe('get in', () => {
  it('returns the items of a list of ids, as plain objects', async () => {
    const items = await ctx.api.modelGetIn('customers', ['1', '3', '999']);
    expect(items.map(item => item.name).sort()).toEqual(['Acme Corp', 'Initech']);
    expect(Object.keys(items[0])).toEqual(
      ['displayName', 'id', 'name', 'email', 'plan', 'mrr', 'isVerified', 'signupDate', 'trialEndsOn', 'notes', 'metadata', 'lat', 'lng']
    );
  });

  it('returns the items of composite ids', async () => {
    const items = await ctx.api.modelGetIn('memberships', ['1|gold', '2|gold']);
    expect(items.map(item => item.customerId).sort()).toEqual([1, 2]);
  });

  it('returns null for an unknown model and nothing without id', async () => {
    expect(await ctx.api.modelGetIn('unknown', ['1'])).toBeNull();
    expect(await ctx.api.modelGetIn('customers', [])).toEqual([]);
    expect(await ctx.api.modelGetIn('customers', undefined)).toEqual([]);
  });
});

describe('create', () => {
  const create = (model, data) => invoke(ctx.api.modelPostOne, { params: { model }, body: { data } });

  it('creates an item and returns its id', async () => {
    const response = await create('customers', { name: 'Hooli', email: 'hi@hooli.com', mrr: 900, unknown: 'ignored' });
    expect(response).toEqual({ status: 200, body: { data: { id: 7 } } });

    const item = await ctx.db.Customer.findByPk(7);
    expect(item.toJSON()).toMatchObject({ name: 'Hooli', email: 'hi@hooli.com', mrr: 900, plan: 'free' });
  });

  it('returns the composite id of an item with a composite primary key', async () => {
    const response = await create('memberships', { customerId: 2, code: 'new one', label: 'New' });
    expect(response).toEqual({ status: 200, body: { data: { id: '2|new%20one' } } });
  });

  it('returns the validation errors by field', async () => {
    const missing = await create('customers', { email: 'hi@hooli.com' });
    expect(missing.status).toBe(403);
    expect(missing.body.message).toBe('An error occured when saving the item');
    expect(missing.body.error_details).toEqual([{ field: 'name', message: 'Customer.name cannot be null' }]);

    const invalid = await create('customers', { name: 'Hooli', email: 'not an email' });
    expect(invalid.status).toBe(403);
    expect(invalid.body.error_details).toEqual([{ field: 'email', message: 'Validation isEmail on email failed' }]);

    const duplicate = await create('invoices', { number: 'INV-001' });
    expect(duplicate.status).toBe(403);
    expect(duplicate.body.error_details[0].field).toBe('number');

    expect(await ctx.db.Customer.count()).toBe(6);
  });

  it('rejects a request without data or for an unknown model', async () => {
    expect(await create('customers', undefined)).toEqual({ status: 403, body: { message: 'Invalid request' } });
    expect(await create('customers', ['a'])).toEqual({ status: 403, body: { message: 'Invalid request' } });
    expect(await create('unknown', { name: 'x' })).toEqual({ status: 403, body: { message: 'Invalid request' } });
  });
});

describe('update', () => {
  const update = (model, id, data) => invoke(ctx.api.modelPutOne, { params: { model, id }, body: { data } });

  it('updates the given fields of an item', async () => {
    const response = await update('customers', '1', { name: 'Acme Inc', mrr: 6000, unknown: 'ignored' });
    expect(response).toEqual({ status: 200, body: { data: { name: 'Acme Inc', mrr: 6000 } } });

    const item = await ctx.db.Customer.findByPk(1);
    expect(item.toJSON()).toMatchObject({ name: 'Acme Inc', mrr: 6000, email: 'acme@example.com' });
    // The others are left as they were
    expect((await ctx.db.Customer.findByPk(2)).name).toBe('Globex');
  });

  it('updates an item by its composite id', async () => {
    const response = await update('memberships', '1|gold', { label: 'Platinum' });
    expect(response.status).toBe(200);
    expect((await ctx.db.Membership.findAll({ where: { label: 'Platinum' } })).map(item => item.customerId)).toEqual([1]);
  });

  it('sets a field to null and updates a date', async () => {
    await update('customers', '1', { notes: null, trialEndsOn: '2030-01-01', signupDate: '2024-05-01T00:00:00.000Z' });
    const item = (await ctx.db.Customer.findByPk(1)).toJSON();
    expect(item.notes).toBeNull();
    expect(item.trialEndsOn).toBe('2030-01-01');
    expect(item.signupDate.toISOString()).toBe('2024-05-01T00:00:00.000Z');
  });

  it('returns the validation errors by field', async () => {
    const response = await update('customers', '1', { email: 'not an email' });
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Unable to update the model');
    expect(response.body.error_details).toEqual([{ field: 'email', message: 'Validation isEmail on email failed' }]);
    expect((await ctx.db.Customer.findByPk(1)).email).toBe('acme@example.com');
  });

  it('does nothing without data to update', async () => {
    expect(await update('customers', '1', {})).toEqual({ status: 200, body: {} });
    expect(await update('customers', '1', { unknown: 1 })).toEqual({ status: 200, body: {} });
  });

  it('rejects an invalid request', async () => {
    expect((await update('unknown', '1', { name: 'x' })).status).toBe(403);
    expect((await update('customers', '1', null)).status).toBe(403);
    expect((await update('customers', undefined, { name: 'x' })).status).toBe(403);
    expect((await update('memberships', '1', { label: 'x' })).status).toBe(403);
    expect((await ctx.db.Customer.findAll({ where: { name: 'x' } })).length).toBe(0);
  });
});

describe('delete', () => {
  const deleteSome = (model, ids) => invoke(ctx.api.modelDeleteSome, { params: { model }, body: { ids } });

  it('deletes the items of a list of ids', async () => {
    const response = await deleteSome('customers', ['4', '5', '999']);
    expect(response).toEqual({ status: 200, body: { deletedCount: 2 } });
    expect((await ctx.db.Customer.findAll({ order: ['id'] })).map(item => item.id)).toEqual([1, 2, 3, 6]);
  });

  it('deletes items by their composite id', async () => {
    const response = await deleteSome('memberships', ['1|gold', '3|a%20b%2Fc']);
    expect(response).toEqual({ status: 200, body: { deletedCount: 2 } });
    expect((await ctx.db.Membership.findAll()).map(item => `${item.customerId}|${item.code}`).sort()).toEqual(['1|beta', '2|gold']);
  });

  it('rejects an invalid request and deletes nothing', async () => {
    expect((await deleteSome('customers', [])).status).toBe(403);
    expect((await deleteSome('customers', undefined)).status).toBe(403);
    expect((await deleteSome('customers', '1')).status).toBe(403);
    expect((await deleteSome('unknown', ['1'])).status).toBe(403);
    expect((await deleteSome('memberships', ['1'])).status).toBe(403);
    // Ids that are not scalars are ignored
    expect(await deleteSome('customers', [{ id: 1 }, ['2'], null])).toEqual({ status: 200, body: { deletedCount: 0 } });
    expect(await ctx.db.Customer.count()).toBe(6);
    expect(await ctx.db.Membership.count()).toBe(4);
  });
});

describe('refs', () => {
  const getRefs = (model, ids, refFields = {}) => invoke(ctx.api.modelGetRefs, {
    params: { model },
    query: { ids },
    headers: { 'am-ref-fields': refFields }
  });

  it('returns the labels of a list of ids, in the same order', async () => {
    const response = await getRefs('customers', ['2', '1', '999'], { customers: 'name plan' });
    expect(response).toEqual({
      status: 200,
      body: {
        data: [
          { value: '2', label: 'Globex enterprise' },
          { value: '1', label: 'Acme Corp pro' },
          { value: '999', label: '999' }
        ]
      }
    });
  });

  it('returns the ids as labels when the model has no reference field', async () => {
    const expected = { status: 200, body: { data: [{ value: '1', label: '1' }, { value: '2', label: '2' }] } };
    expect(await getRefs('customers', ['1', '2'])).toEqual(expected);
    expect(await getRefs('customers', ['1', '2'], { invoices: 'number' })).toEqual(expected);
    expect(await getRefs('customers', ['1', '2'], { customers: 'unknown; DROP TABLE customers' })).toEqual(expected);
  });

  it('returns the labels of composite ids', async () => {
    const response = await getRefs('memberships', ['3|a%20b%2Fc', '1|gold'], { memberships: 'label' });
    expect(response.body.data).toEqual([
      { value: '3|a%20b%2Fc', label: 'Special characters' },
      { value: '1|gold', label: 'Gold member' }
    ]);
  });

  it('rejects a request without ids', async () => {
    expect((await getRefs('customers', undefined, { customers: 'name' })).status).toBe(403);
  });
});

describe('autocomplete', () => {
  const autocomplete = (model, s, refFields = {}) => invoke(ctx.api.modelGetAutocomplete, {
    params: { model },
    query: { s },
    headers: { 'am-ref-fields': refFields }
  });

  it('searches in the reference fields of the model and labels the items with them', async () => {
    const response = await autocomplete('customers', 'corp', { customers: 'name plan' });
    expect(response).toEqual({
      status: 200,
      body: {
        data: [
          { label: 'Acme Corp pro', value: 1 },
          { label: 'Umbrella_Corp pro', value: 5 }
        ]
      }
    });

    // Not in the other fields
    expect((await autocomplete('customers', 'example.com', { customers: 'name' })).body.data).toEqual([]);
  });

  it('finds an item by its id', async () => {
    const response = await autocomplete('customers', '2', { customers: 'name' });
    expect(response.body.data).toEqual([{ label: 'Globex', value: 2 }]);
  });

  it('searches in the text fields and labels the items with their id without reference field', async () => {
    const response = await autocomplete('customers', 'globex.io');
    expect(response.body.data).toEqual([{ label: '2', value: 2 }]);
  });

  it('takes "%" and "_" as plain characters', async () => {
    expect((await autocomplete('customers', '%', { customers: 'name' })).body.data).toEqual([{ label: '100% Organic', value: 4 }]);
    expect((await autocomplete('customers', '_', { customers: 'name' })).body.data).toEqual([{ label: 'Umbrella_Corp', value: 5 }]);
  });

  it('returns 10 items at most', async () => {
    await ctx.db.Customer.bulkCreate(Array.from({ length: 15 }, (v, i) => ({ name: `Many ${i}` })));
    const response = await autocomplete('customers', 'many', { customers: 'name' });
    expect(response.body.data).toHaveLength(10);
  });

  it('returns the composite id of the items with a composite primary key', async () => {
    const response = await autocomplete('memberships', 'gold', { memberships: 'label' });
    expect(response.body.data).toEqual([
      { label: 'Gold member', value: '1|gold' },
      { label: 'Gold member', value: '2|gold' }
    ]);
  });

  it('rejects a request without search or for an unknown model', async () => {
    expect((await autocomplete('customers', '')).status).toBe(403);
    expect((await autocomplete('customers', undefined)).status).toBe(403);
    expect((await autocomplete('unknown', 'a')).status).toBe(403);
  });
});

describe('aggregate (one query, for the AI agents)', () => {
  it('counts, sums and groups by a field, with filters', async () => {
    const paid = { operator: 'and', list: [{ field: 'status', operator: 'is', value: 'paid' }] };
    const total = await ctx.api.modelAggregate('invoices');
    expect(total).toBeGreaterThan(0);
    expect(await ctx.api.modelAggregate('invoices', { operation: 'sum', field: 'total', filters: paid })).toBe(8000);

    const byStatus = await ctx.api.modelAggregate('invoices', { operation: 'sum', field: 'total', group_by: 'status' });
    expect(byStatus[0]).toEqual({ key: 'paid', value: 8000 });
    expect(byStatus.map(row => row.key)).toContain('paid');
    const counts = await ctx.api.modelAggregate('invoices', { group_by: 'status' });
    expect(counts.reduce((sum, row) => sum + row.value, 0)).toBe(total);
    expect(typeof await ctx.api.modelAggregate('invoices', { operation: 'max', field: 'total' })).toBe('number');
  });

  it('keeps the precision of the values, and gives nothing for a minimum of no row', async () => {
    const sum = await ctx.api.modelAggregate('invoices', { operation: 'sum', field: 'total' });
    const count = await ctx.api.modelAggregate('invoices');
    // Was rounded to 2 decimals: a rate of 0.00125 came out as 0
    // MySQL itself gives the average of an integer column with 4 decimals
    const digits = ctx.sequelize.getDialect() === 'mysql' ? 3 : 8;
    expect(await ctx.api.modelAggregate('invoices', { operation: 'avg', field: 'total' })).toBeCloseTo(sum / count, digits);
    expect(await ctx.api.modelAggregate('invoices', { operation: 'min', field: 'number' })).toBe('INV-001');

    const none = { operator: 'and', list: [{ field: 'number', operator: 'is', value: 'nope' }] };
    expect(await ctx.api.modelAggregate('invoices', { operation: 'min', field: 'total', filters: none })).toBeNull();
    expect(await ctx.api.modelAggregate('invoices', { operation: 'sum', field: 'total', filters: none })).toBe(0);
  });

  it('says which values an enum takes, instead of a query PostgreSQL refuses', async () => {
    const wrong = operator => ({ operator: 'and', list: [{ field: 'status', operator, value: operator === 'is_one_of' ? ['paid', 'nope'] : 'nope' }] });
    for (const operator of ['is', 'is_not', 'is_one_of']) {
      await expect(ctx.api.modelAggregate('invoices', { filters: wrong(operator) }))
        .rejects.toThrow('"nope" is not a value of the field "status" (paid, open, refunded, void)');
    }
    // The values it has, and no value at all, still filter
    const known = { operator: 'and', list: [{ field: 'status', operator: 'is_one_of', value: ['paid', 'void'] }] };
    expect(await ctx.api.modelAggregate('invoices', { filters: known })).toBe(4);
    const empty = { operator: 'and', list: [{ field: 'status', operator: 'is', value: null }] };
    expect(await ctx.api.modelAggregate('invoices', { filters: empty })).toBe(0);
  });

  it('only accepts the columns of the model', async () => {
    await expect(ctx.api.modelAggregate('invoices', { operation: 'sum', field: 'total); DROP TABLE invoices; --' })).rejects.toThrow('Unknown field');
    await expect(ctx.api.modelAggregate('invoices', { group_by: 'nope' })).rejects.toThrow('Unknown field');
    await expect(ctx.api.modelAggregate('invoices', { operation: 'median', field: 'total' })).rejects.toThrow('Unknown operation');
    await expect(ctx.api.modelAggregate('invoices', { operation: 'sum' })).rejects.toThrow('"field" is required');
    await expect(ctx.api.modelAggregate('ghosts')).rejects.toThrow('Unknown model');
  });
});

describe('free read-only SQL (for the agent keys that allow it)', () => {
  it('runs joins and aggregates, and caps the rows', async () => {
    const joined = await ctx.api.rawQuery(`
      SELECT c.name, COUNT(i.id) AS invoices, SUM(i.total) AS total
      FROM customers c JOIN invoices i ON i.customer_id = c.id
      WHERE i.status = 'paid'
      GROUP BY c.name
      ORDER BY total DESC
      LIMIT 3;
    `);
    expect(joined.truncated).toBe(false);
    expect(joined.rows.length).toBeGreaterThan(0);
    expect(Object.keys(joined.rows[0])).toEqual(['name', 'invoices', 'total']);
    // PostgreSQL and MySQL return big sums as text
    expect(joined.rows.reduce((sum, row) => sum + Number(row.total), 0)).toBe(8000);

    const capped = await ctx.api.rawQuery('SELECT id FROM invoices', { maxRows: 2 });
    expect(capped).toEqual({ rows: [expect.anything(), expect.anything()], truncated: true });
    expect(Number((await ctx.api.rawQuery('WITH paid AS (SELECT * FROM invoices WHERE status = \'paid\') SELECT COUNT(*) AS n FROM paid')).rows[0].n)).toBeGreaterThan(0);

    // What an agent needs to write a query
    expect(ctx.api.getModelStorage(ctx.sequelize.models.Invoice || Object.values(ctx.sequelize.models)[0])).toMatchObject({ dialect: ctx.sequelize.getDialect(), table: expect.any(String) });
  });

  it('refuses whatever is not a single SELECT, and never writes', async () => {
    const count = async () => Number((await ctx.api.rawQuery('SELECT COUNT(*) AS n FROM invoices')).rows[0].n);
    const before = await count();
    for (const sql of [
      'DELETE FROM invoices',
      'UPDATE invoices SET total = 0',
      'DROP TABLE invoices',
      'SELECT 1; DELETE FROM invoices',
      'SELECT 1) AS x; DELETE FROM invoices; --',
      "WITH gone AS (SELECT 1) DELETE FROM invoices",
      "WITH gone AS (SELECT 1) INSERT INTO invoices (number) VALUES ('x')",
      'PRAGMA writable_schema = 1',
      "SELECT * FROM invoices WHERE number = 'a;b'",
      '',
      null
    ]) {
      await expect(ctx.api.rawQuery(sql)).rejects.toThrow(ctx.api.rawQuery.RawQueryError);
    }
    expect(await count()).toBe(before);
  });

  // The database itself refuses to write, and cuts a query that runs for too long
  const onPostgres = process.env.BACKDESK_TEST_DB && process.env.BACKDESK_TEST_DB.startsWith('postgres') ? it : it.skip;
  onPostgres('PostgreSQL: read-only transaction and statement timeout', async () => {
    // A function that writes, hidden in a SELECT
    await expect(ctx.api.rawQuery("SELECT nextval(pg_get_serial_sequence('customers', 'id'))")).rejects.toThrow(/read-only transaction/);
    await expect(ctx.api.rawQuery("SELECT set_config('statement_timeout', '0', false), pg_sleep(3)", { timeoutMs: 300 })).rejects.toThrow(/statement timeout/);
    // The next query of the pool is not affected
    expect((await ctx.api.rawQuery('SELECT 1 AS one')).rows).toEqual([{ one: 1 }]);
    await ctx.db.Customer.create({ name: 'Still writable outside' });
  });

  const onMysql = process.env.BACKDESK_TEST_DB && process.env.BACKDESK_TEST_DB.startsWith('mysql') ? it : it.skip;
  onMysql('MySQL: read-only transaction and execution time limit', async () => {
    // A slow query (a cross join of the catalog) is cut
    const slow = 'SELECT COUNT(*) FROM information_schema.columns a, information_schema.columns b, information_schema.columns c';
    await expect(ctx.api.rawQuery(slow, { timeoutMs: 200 })).rejects.toThrow(/maximum statement execution time|interrupted/i);
    expect((await ctx.api.rawQuery('SELECT 1 AS one')).rows).toEqual([{ one: 1 }]);
    await ctx.db.Customer.create({ name: 'Still writable outside' });
  });
});
