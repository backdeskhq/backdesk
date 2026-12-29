const { createContext, invoke, filters, rule } = require('./setup');

let ctx;

beforeAll(async () => {
  ctx = await createContext();
});

afterAll(async () => {
  await ctx.sequelize.close();
});

const getAll = (model, query = {}, headers = {}) => invoke(ctx.api.modelGetAll, { params: { model }, query, headers });
const ids = response => response.body.data.map(item => item.id);
const sortedIds = response => ids(response).sort((a, b) => a - b);
const filtered = async (model, list, operator) => {
  const response = await getAll(model, { rows: 100, filters: filters(list, operator) });
  expect(response.status).toBe(200);
  return sortedIds(response);
};

describe('list', () => {
  it('returns the items, the most recent first, with the count and the pagination', async () => {
    const response = await getAll('customers');
    expect(response.status).toBe(200);
    expect(ids(response)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(response.body.count).toBe(6);
    expect(response.body.pagination).toEqual({ current: 1, count: 1, rows_per_page: 10 });
    expect(response.body.data[5]).toEqual({
      id: 1,
      name: 'Acme Corp',
      email: 'acme@example.com',
      plan: 'pro',
      mrr: 5000,
      isVerified: true,
      signupDate: '2024-01-15T10:00:00.000Z',
      trialEndsOn: null,
      notes: 'VIP customer',
      metadata: { source: 'ads' },
      lat: 48.86,
      lng: 2.35,
      displayName: 'Acme Corp (pro)'
    });
  });

  it('rejects an unknown model', async () => {
    const response = await getAll('unknown');
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Invalid request');
  });

  it('paginates', async () => {
    const page1 = await getAll('customers', { rows: 4 });
    expect(ids(page1)).toEqual([6, 5, 4, 3]);
    expect(page1.body.pagination).toEqual({ current: 1, count: 2, rows_per_page: 4 });

    const page2 = await getAll('customers', { rows: '4', page: '2' });
    expect(ids(page2)).toEqual([2, 1]);
    expect(page2.body.count).toBe(6);
    expect(page2.body.pagination).toEqual({ current: 2, count: 2, rows_per_page: 4 });
  });

  it('caps the rows per page and ignores invalid values', async () => {
    const capped = await getAll('customers', { rows: 1000000, page: -3 });
    expect(capped.body.pagination).toEqual({ current: 1, count: 1, rows_per_page: 1000 });
    expect(ctx.logs[ctx.logs.length - 2] + ctx.logs[ctx.logs.length - 1]).toContain(process.env.BACKDESK_TEST_DB ? 'LIMIT' : 'LIMIT 0, 1000');

    const invalid = await getAll('customers', { rows: 'abc', page: 'x' });
    expect(invalid.body.pagination).toEqual({ current: 1, count: 1, rows_per_page: 10 });
  });

  it('only fetches the requested fields (and the primary key)', async () => {
    const response = await getAll('customers', { rows: 1 }, { 'am-model-fields': ['name', 'unknown', 'mrr'] });
    expect(response.body.data[0]).toEqual({ id: 6, name: 'John Doe Ltd', mrr: null });

    // A JSON string, as sent by the browser, is accepted too
    const json = await getAll('customers', { rows: 1 }, { 'am-model-fields': '["email"]' });
    expect(json.body.data[0]).toEqual({ id: 6, email: 'john@doe.com' });
  });
});

describe('sort', () => {
  it('sorts by a field, in both directions', async () => {
    const asc = await getAll('customers', { order: [['name', 'ASC']] });
    expect(asc.body.data.map(item => item.name)).toEqual(['100% Organic', 'Acme Corp', 'Globex', 'Initech', 'John Doe Ltd', 'Umbrella_Corp']);

    const desc = await getAll('customers', { order: [['mrr', 'desc']] });
    expect(ids(desc).slice(0, 3)).toEqual([2, 5, 1]);
  });

  it('sorts by an attribute whose column has another name', async () => {
    const response = await getAll('customers', { order: [['signupDate', 'DESC']], rows: 3 });
    expect(ids(response)).toEqual([5, 4, 3]);
  });

  // (PostgreSQL and MySQL sort an ENUM by the order of its values, not by their name)
  (process.env.BACKDESK_TEST_DB ? it.skip : it)('breaks the ties with the primary key', async () => {
    const response = await getAll('customers', { order: [['plan', 'ASC']] });
    expect(ids(response)).toEqual([2, 3, 4, 1, 5, 6]);
  });

  it('falls back to the default order when the field is not a column of the model', async () => {
    const injections = [
      [['name; DROP TABLE customers', 'ASC']],
      [['displayName', 'ASC']],
      [['unknown', 'DESC']],
      [['name', 'ASC; DROP TABLE customers']],
      [['name']],
      'name',
      [[{ raw: 'RANDOM()' }, 'ASC']]
    ];
    for (const order of injections) {
      const response = await getAll('customers', { order });
      expect(response.status).toBe(200);
      expect(ids(response)).toEqual([6, 5, 4, 3, 2, 1]);
    }
    expect(await ctx.db.Customer.count()).toBe(6);
  });
});

describe('filter on several values', () => {
  it('is_one_of keeps the items whose field is one of the values', async () => {
    const filters = { operator: 'and', list: [{ field: 'plan', operator: 'is_one_of', value: ['pro', 'enterprise'] }] };
    expect(sortedIds(await getAll('customers', { filters }))).toEqual([1, 2, 5, 6]);
    // Numbers are read as numbers
    const byId = { operator: 'and', list: [{ field: 'id', operator: 'is_one_of', value: ['1', 3] }] };
    expect(sortedIds(await getAll('customers', { filters: byId }))).toEqual([1, 3]);
    // Not a list, or a list of objects: refused
    for (const value of ['pro', [], [{ $ne: null }]]) {
      const bad = { operator: 'and', list: [{ field: 'plan', operator: 'is_one_of', value }] };
      expect((await getAll('customers', { filters: bad })).status).toBe(403);
    }
  });
});

describe('filters on dates and ranges', () => {
  const one = (field, operator, value) => ({ filters: { operator: 'and', list: [{ field, operator, value }] } });

  it('is_between keeps both bounds: numbers, days of a date and time column, date-only columns', async () => {
    expect(sortedIds(await getAll('customers', one('mrr', 'is_between', [5000, 7500])))).toEqual([1, 5]);
    // Days are whole days: the 20th at 08:30 and the 25th at 23:30 are inside
    expect(sortedIds(await getAll('customers', one('signupDate', 'is_between', ['2024-02-19', '2024-02-27'])))).toEqual([2, 3]);
    expect(sortedIds(await getAll('customers', one('trialEndsOn', 'is_between', ['2024-03-10', '2024-03-19'])))).toEqual([3, 4]);
    // Instants are compared as they are
    expect(sortedIds(await getAll('customers', one('signupDate', 'is_between', ['2024-01-15T09:00:00Z', '2024-01-15T11:00:00Z'])))).toEqual([1]);
    for (const value of ['2024-01-01', ['2024-01-01'], ['2024-01-01', '2024-02-01', '2024-03-01'], [null, '2024-02-01']]) {
      expect((await getAll('customers', one('signupDate', 'is_between', value))).status).toBe(403);
    }
  });

  it('a day on a date and time column is the whole day, not its first instant', async () => {
    // Customer 1 signed up on the 15th at 10:00
    expect(sortedIds(await getAll('customers', one('signupDate', 'is', '2024-01-15')))).toEqual([1]);
    expect(sortedIds(await getAll('customers', one('signupDate', 'is_not', '2024-01-15')))).toEqual([2, 3, 4, 5, 6]);
    // After the 15th starts the day after; before the 15th ends the day before
    expect(sortedIds(await getAll('customers', one('signupDate', 'is_after', '2024-01-15')))).toEqual([2, 3, 4, 5]);
    expect(sortedIds(await getAll('customers', one('signupDate', 'is_before', '2024-01-15')))).toEqual([]);
  });

  it('periods that include today', async () => {
    // Events: 1 today, 2 yesterday, 4 the previous month, 5 the previous year, 6 three years ago, 8 without date
    for (const field of ['happenedAt', 'happenedOn']) {
      const last7 = sortedIds(await getAll('events', one(field, 'is_in_last_7_days')));
      expect(last7).toEqual(expect.arrayContaining([1, 2]));
      [5, 6, 7, 8].forEach(id => expect(last7).not.toContain(id));
      expect(sortedIds(await getAll('events', one(field, 'is_in_last_30_days')))).toEqual(expect.arrayContaining([1, 2]));
      for (const operator of ['is_in_current_week', 'is_in_current_month', 'is_in_current_year']) {
        const ids = sortedIds(await getAll('events', one(field, operator)));
        expect(ids).toContain(1);
        [5, 6, 8].forEach(id => expect(ids).not.toContain(id));
      }
      expect(sortedIds(await getAll('events', one(field, 'is_in_current_month')))).not.toContain(4);
    }
  });
});

describe('search', () => {
  it('searches in the text fields, whatever the case', async () => {
    expect(sortedIds(await getAll('customers', { search: 'ACME' }))).toEqual([1]);
    expect(sortedIds(await getAll('customers', { search: '  globex.IO ' }))).toEqual([2]);
    // Enum values are searched too
    expect(sortedIds(await getAll('customers', { search: 'enterprise' }))).toEqual([2]);
  });

  it('finds the items whose referenced item matches, by the label the list shows', async () => {
    const headers = { 'am-ref-fields': { customers: 'name' } };
    // The invoices of "Acme Corp": nothing in an invoice says "acme"
    expect(sortedIds(await getAll('invoices', { search: 'acme' }, headers))).toEqual([1, 2]);
    expect((await getAll('invoices', { search: 'acme' }, headers)).body.count).toBe(2);
    // Without a label, a reference is only an id: nothing to search in
    expect(sortedIds(await getAll('invoices', { search: 'acme' }))).toEqual([]);
    // The id of a referenced item is not searched (customer 1 is not "INV-001")
    expect(sortedIds(await getAll('invoices', { search: 'INV-001' }, headers))).toEqual([1]);
  });

  it('returns the count of the search', async () => {
    const response = await getAll('customers', { search: 'corp', rows: 1 });
    expect(response.body.count).toBe(2);
    expect(response.body.pagination.count).toBe(2);
    expect(response.body.data).toHaveLength(1);
  });

  it('finds an item by its id', async () => {
    expect(sortedIds(await getAll('customers', { search: '3' }))).toEqual([3]);
    // "100" is in a name, and is no id
    expect(sortedIds(await getAll('customers', { search: '100' }))).toEqual([4]);
  });

  it('finds every word in any field', async () => {
    expect(sortedIds(await getAll('customers', { search: 'doe john' }))).toEqual([6]);
    expect(sortedIds(await getAll('customers', { search: 'acme pro' }))).toEqual([1]);
    expect(sortedIds(await getAll('customers', { search: 'acme enterprise' }))).toEqual([]);
  });

  it('takes "%" and "_" as plain characters', async () => {
    expect(sortedIds(await getAll('customers', { search: '%' }))).toEqual([4]);
    expect(sortedIds(await getAll('customers', { search: '_' }))).toEqual([4, 5]);
    expect(sortedIds(await getAll('customers', { search: 'a_b' }))).toEqual([5]);
    expect(sortedIds(await getAll('customers', { search: '100%' }))).toEqual([4]);
    expect(sortedIds(await getAll('customers', { search: '%corp%' }))).toEqual([]);
  });

  it('is not open to SQL injection', async () => {
    expect(sortedIds(await getAll('customers', { search: "' OR 1=1 --" }))).toEqual([]);
    expect(sortedIds(await getAll('customers', { search: "'; DROP TABLE customers; --" }))).toEqual([]);
    expect(sortedIds(await getAll('customers', { search: 'a\\' }))).toEqual([]);
    expect(await ctx.db.Customer.count()).toBe(6);
  });

  it('searches in the given fields only, when they are columns of the model', async () => {
    expect(sortedIds(await getAll('customers', { search: 'pro', search_in_fields: ['name'] }))).toEqual([]);
    expect(sortedIds(await getAll('customers', { search: 'pro', search_in_fields: ['plan'] }))).toEqual([1, 5, 6]);
    // Unknown fields are dropped: the default ones are used
    expect(sortedIds(await getAll('customers', { search: 'acme', search_in_fields: ['1=1); --', 'displayName'] }))).toEqual([1]);
  });
});

describe('filters', () => {
  it('is / is not', async () => {
    expect(await filtered('customers', [rule('plan', 'is', 'pro')])).toEqual([1, 5, 6]);
    expect(await filtered('customers', [rule('name', 'is', 'Globex')])).toEqual([2]);
    expect(await filtered('customers', [rule('mrr', 'is', '5000')])).toEqual([1]);
    expect(await filtered('customers', [rule('mrr', 'is', 5000)])).toEqual([1]);
    expect(await filtered('customers', [rule('plan', 'is_not', 'pro')])).toEqual([2, 3, 4]);
    // The items without value are not the given value
    expect(await filtered('customers', [rule('mrr', 'is_not', 0)])).toEqual([1, 2, 5, 6]);
    expect(await filtered('customers', [rule('mrr', 'is', null)])).toEqual([6]);
    expect(await filtered('customers', [rule('mrr', 'is_not', null)])).toEqual([1, 2, 3, 4, 5]);
  });

  it('is / is not on a reference and on a date', async () => {
    expect(await filtered('invoices', [rule('customerId', 'is', '2')])).toEqual([3, 4]);
    expect(await filtered('invoices', [rule('customerId', 'is_not', 2)])).toEqual([1, 2, 5, 6, 7]);
    expect(await filtered('invoices', [rule('issuedOn', 'is', '2024-03-04')])).toEqual([4]);
    expect(await filtered('invoices', [rule('issuedOn', 'is_not', '2024-03-04')])).toEqual([1, 2, 3, 5, 6, 7]);
    expect(await filtered('invoices', [rule('paidAt', 'is', '2024-01-11T12:00:00.000Z')])).toEqual([1]);
    expect(await filtered('customers', [rule('signupDate', 'is', '2024-02-20T08:30:00.000Z')])).toEqual([2]);
  });

  it('is present / is blank', async () => {
    // An empty text is blank
    expect(await filtered('customers', [rule('notes', 'is_present')])).toEqual([1, 4, 5, 6]);
    expect(await filtered('customers', [rule('notes', 'is_blank')])).toEqual([2, 3]);
    expect(await filtered('customers', [rule('mrr', 'is_present')])).toEqual([1, 2, 3, 4, 5]);
    expect(await filtered('customers', [rule('mrr', 'is_blank')])).toEqual([6]);
    expect(await filtered('customers', [rule('trialEndsOn', 'is_present')])).toEqual([3, 4]);
    expect(await filtered('customers', [rule('signupDate', 'is_blank')])).toEqual([6]);
    expect(await filtered('customers', [rule('plan', 'is_present')])).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('starts with / ends with / contains / not contains', async () => {
    expect(await filtered('customers', [rule('name', 'starts_with', 'glo')])).toEqual([2]);
    expect(await filtered('customers', [rule('name', 'starts_with', 'corp')])).toEqual([]);
    expect(await filtered('customers', [rule('name', 'ends_with', 'CORP')])).toEqual([1, 5]);
    expect(await filtered('customers', [rule('name', 'ends_with', 'acme')])).toEqual([]);
    expect(await filtered('customers', [rule('email', 'contains', '@EXAMPLE.')])).toEqual([1]);
    expect(await filtered('customers', [rule('email', 'not_contains', '.com')])).toEqual([2]);
    // The items without value do not contain the given value
    expect(await filtered('customers', [rule('notes', 'not_contains', 'customer')])).toEqual([2, 3, 4, 5, 6]);
  });

  it('takes "%" and "_" as plain characters in the text operators', async () => {
    expect(await filtered('customers', [rule('name', 'contains', '%')])).toEqual([4]);
    expect(await filtered('customers', [rule('name', 'contains', '_')])).toEqual([5]);
    expect(await filtered('customers', [rule('notes', 'contains', 'a_b')])).toEqual([5]);
    expect(await filtered('customers', [rule('name', 'starts_with', '100%')])).toEqual([4]);
    expect(await filtered('customers', [rule('name', 'starts_with', '%')])).toEqual([]);
    expect(await filtered('customers', [rule('name', 'ends_with', '_Corp')])).toEqual([5]);
    expect(await filtered('customers', [rule('name', 'ends_with', '%')])).toEqual([]);
    expect(await filtered('customers', [rule('name', 'not_contains', '%')])).toEqual([1, 2, 3, 5, 6]);
    expect(await filtered('customers', [rule('name', 'contains', "' OR '1'='1")])).toEqual([]);
  });

  it('is true / is false', async () => {
    expect(await filtered('customers', [rule('isVerified', 'is_true')])).toEqual([1, 2, 5]);
    expect(await filtered('customers', [rule('isVerified', 'is_false')])).toEqual([3, 4]);
  });

  it('is greater than / is less than', async () => {
    expect(await filtered('customers', [rule('mrr', 'is_greater_than', 5000)])).toEqual([2, 5]);
    expect(await filtered('customers', [rule('mrr', 'is_greater_than', '5000')])).toEqual([2, 5]);
    expect(await filtered('customers', [rule('mrr', 'is_less_than', '5000')])).toEqual([3, 4]);
    expect(await filtered('customers', [rule('lat', 'is_less_than', '48.5')])).toEqual([3]);
  });

  it('is before / is after', async () => {
    expect(await filtered('customers', [rule('signupDate', 'is_before', '2024-02-20T08:30:00.000Z')])).toEqual([1]);
    expect(await filtered('customers', [rule('signupDate', 'is_after', '2024-02-25T23:00:00.000Z')])).toEqual([3, 4, 5]);
    expect(await filtered('invoices', [rule('issuedOn', 'is_before', '2024-03-03')])).toEqual([1, 2]);
    expect(await filtered('invoices', [rule('issuedOn', 'is_after', '2024-03-15')])).toEqual([6, 7]);
    // A date and time on a date only column
    expect(await filtered('invoices', [rule('issuedOn', 'is_after', '2024-03-15T10:00:00.000Z')])).toEqual([6, 7]);
  });

  it.each(['happenedAt', 'happenedOn'])('is today / was yesterday / was in previous week, month, year (%s)', async field => {
    const names = async operator => {
      const response = await getAll('events', { rows: 100, filters: filters([rule(field, operator)]) });
      expect(response.status).toBe(200);
      return response.body.data.map(item => item.name);
    };

    expect(await names('is_today')).toEqual(['today']);
    expect(await names('was_yesterday')).toEqual(['yesterday']);

    const previousWeek = await names('was_in_previous_week');
    expect(previousWeek).toContain('previous_week');
    const previousMonth = await names('was_in_previous_month');
    expect(previousMonth).toContain('previous_month');
    const previousYear = await names('was_in_previous_year');
    expect(previousYear).toContain('previous_year');

    [previousWeek, previousMonth, previousYear].forEach(list => {
      expect(list).not.toContain('today');
      expect(list).not.toContain('old');
      expect(list).not.toContain('future');
      expect(list).not.toContain('never');
    });
  });

  it('combines the filters with and / or, and nested groups', async () => {
    expect(await filtered('customers', [rule('plan', 'is', 'pro'), rule('isVerified', 'is_true')])).toEqual([1, 5]);
    expect(await filtered('customers', [rule('plan', 'is', 'enterprise'), rule('mrr', 'is', 0)], 'or')).toEqual([2, 3, 4]);

    // plan is free AND (name contains "organic" OR trial ends before the 15th)
    expect(await filtered('customers', [
      rule('plan', 'is', 'free'),
      { type: 'group', operator: 'or', list: [rule('name', 'contains', 'organic'), rule('trialEndsOn', 'is_before', '2024-03-15')] }
    ])).toEqual([3, 4]);

    // (plan is pro AND mrr > 5000) OR (plan is free AND verified)
    expect(await filtered('customers', [
      { type: 'group', operator: 'and', list: [rule('plan', 'is', 'pro'), rule('mrr', 'is_greater_than', 5000)] },
      { operator: 'and', list: [rule('plan', 'is', 'free'), rule('isVerified', 'is_true')] }
    ], 'or')).toEqual([5]);
  });

  it('accepts the filters as a JSON string and ignores the empty lines', async () => {
    const response = await getAll('customers', { filters: JSON.stringify(filters([{}, rule('plan', 'is', 'enterprise')])) });
    expect(ids(response)).toEqual([2]);

    expect(await filtered('customers', [{}])).toEqual([1, 2, 3, 4, 5, 6]);
    expect(await filtered('customers', [{ type: 'group', operator: 'and', list: [] }])).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('rejects the fields that are not columns of the model, the unknown operators and the invalid values', async () => {
    const rejected = async (list, message) => {
      const response = await getAll('customers', { filters: filters(list) });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe(message);
    };

    await rejected([rule('unknown', 'is', 'x')], 'Invalid filter field "unknown"');
    await rejected([rule('name"; DROP TABLE customers; --', 'is', 'x')], 'Invalid filter field "name"; DROP TABLE customers; --"');
    await rejected([rule('displayName', 'contains', 'x')], 'Invalid filter field "displayName"');
    await rejected([rule('Customer.name', 'is', 'x')], 'Invalid filter field "Customer.name"');
    await rejected([rule('name', 'regexp', 'x')], 'Invalid filter operator "regexp"');
    await rejected([rule('name', 'is', { $ne: null })], 'Invalid value for the field "name"');
    await rejected([rule('name', 'is', ['a', 'b'])], 'Invalid value for the field "name"');
    await rejected([rule('name', 'contains', '')], 'Missing value for the field "name"');
    await rejected([rule('mrr', 'is_greater_than', '1 OR 1=1')], 'Invalid number for the field "mrr"');
    await rejected([rule('signupDate', 'is_before', 'not a date')], 'Invalid date for the field "signupDate"');
    await rejected([rule('isVerified', 'is', 'maybe')], 'Invalid boolean for the field "isVerified"');
    await rejected([{ operator: 'xor', list: [rule('name', 'is', 'x')] }], 'Invalid filters');

    expect(await ctx.db.Customer.count()).toBe(6);
  });
});

describe('segments', () => {
  it('applies the segment of the model', async () => {
    expect(sortedIds(await getAll('customers', { segment: { type: 'code', data: 'paying' } }))).toEqual([1, 2, 5]);
    // A segment whose query is a function, sent as a JSON string
    expect(sortedIds(await getAll('customers', { segment: '{"type":"code","data":"big"}' }))).toEqual([2, 5]);
  });

  it('combines the segment, the filters and the search', async () => {
    const response = await getAll('customers', {
      segment: { type: 'code', data: 'paying' },
      filters: filters([rule('plan', 'is', 'pro')]),
      search: 'corp'
    });
    expect(sortedIds(response)).toEqual([1, 5]);
    expect(response.body.count).toBe(2);
  });

  it('ignores an unknown segment', async () => {
    expect(await getAll('customers', { segment: { type: 'code', data: 'unknown' } }).then(r => r.body.count)).toBe(6);
  });
});

describe('references', () => {
  it('returns the referenced items as links, labeled with the reference fields of their model', async () => {
    const response = await getAll('invoices', { order: [['id', 'ASC']] }, { 'am-ref-fields': { customers: 'name plan' } });
    expect(response.status).toBe(200);
    expect(response.body.count).toBe(7);
    expect(response.body.data[0]).toEqual({
      id: 1,
      number: 'INV-001',
      total: 1000,
      status: 'paid',
      issuedOn: '2024-01-10',
      paidAt: '2024-01-11T12:00:00.000Z',
      customerId: { type: 'ref', id: 1, label: 'Acme Corp pro' }
    });
    expect(response.body.data.map(item => item.customerId)).toEqual([
      { type: 'ref', id: 1, label: 'Acme Corp pro' },
      { type: 'ref', id: 1, label: 'Acme Corp pro' },
      { type: 'ref', id: 2, label: 'Globex enterprise' },
      { type: 'ref', id: 2, label: 'Globex enterprise' },
      { type: 'ref', id: 3, label: 'Initech free' },
      // No customer, then a customer deleted since
      null,
      '(deleted)'
    ]);
  });

  it('labels the references with their id when their model has no reference field', async () => {
    const response = await getAll('invoices', { rows: 1, order: [['id', 'ASC']] }, { 'am-ref-fields': { customers: 'unknown' } });
    expect(response.body.data[0].customerId).toEqual({ type: 'ref', id: 1, label: '1' });
  });

  it('does not join the referenced model when its field is not fetched', async () => {
    ctx.logs.length = 0;
    const response = await getAll('invoices', { rows: 1 }, { 'am-model-fields': ['number'], 'am-ref-fields': { customers: 'name' } });
    expect(response.body.data[0]).toEqual({ id: 7, number: 'INV-007' });
    expect(ctx.logs.join('\n')).not.toContain('JOIN');
  });

  it('filters, searches and sorts with the references included', async () => {
    const response = await getAll('invoices', {
      search: 'inv',
      filters: filters([rule('status', 'is', 'paid'), rule('number', 'contains', '00')]),
      order: [['total', 'DESC']]
    }, { 'am-ref-fields': { customers: 'name' } });
    expect(ids(response)).toEqual([3, 2, 1]);
    expect(response.body.data[0].customerId).toEqual({ type: 'ref', id: 2, label: 'Globex' });
  });
});

describe('composite primary keys', () => {
  it('annotates the items with their composite id', async () => {
    const response = await getAll('memberships', {}, { 'am-ref-fields': { customers: 'name' } });
    expect(response.status).toBe(200);
    expect(response.body.count).toBe(4);
    expect(response.body.data.map(item => item.amCompositeId).sort()).toEqual(['1|beta', '1|gold', '2|gold', '3|a%20b%2Fc']);
    const gold = response.body.data.find(item => item.amCompositeId === '2|gold');
    expect(gold).toEqual({
      customerId: { type: 'ref', id: 2, label: 'Globex' },
      code: 'gold',
      label: 'Gold member',
      amCompositeId: '2|gold'
    });
  });
});

describe('inline actions', () => {
  it('lists the inline actions each item can run', async () => {
    const response = await getAll('customers', { order: [['id', 'ASC']] }, { 'am-inline-actions': ['verify', 'archive', 'unknown'] });
    expect(response.body.data.map(item => item._am_inline_actions)).toEqual([
      ['archive'],
      ['archive'],
      ['verify', 'archive'],
      ['verify', 'archive'],
      ['archive'],
      ['verify', 'archive']
    ]);
  });

  it('adds nothing without inline action', async () => {
    const response = await getAll('customers', { rows: 1 });
    expect(response.body.data[0]._am_inline_actions).toBeUndefined();
  });
});
