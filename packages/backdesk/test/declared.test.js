// The `modelSettings`, `dashboards`, `name` and `logo` options: how the admin panel looks only comes
// from the code. Nothing is stored and nothing is edited in the UI.
// Nothing is read from the database here: the models are only described.
const { Sequelize, DataTypes } = require('sequelize');
const backdesk = require('../index');
const { XHR, OWNER, createApp, setupOwner, request } = require('./helpers');

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
const options = tableName => ({ tableName, timestamps: false });

const Company = sequelize.define('companies', {
  name: { type: DataTypes.STRING },
  logo: { type: DataTypes.TEXT },
  plan: { type: DataTypes.ENUM('free', 'pro') },
  mrr: { type: DataTypes.INTEGER },
  api_token: { type: DataTypes.STRING },
  metadata: { type: DataTypes.JSON },
  created_at: { type: DataTypes.DATE }
}, options('companies'));

const Contact = sequelize.define('contacts', {
  avatar: { type: DataTypes.TEXT },
  firstname: { type: DataTypes.STRING },
  lastname: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING }
}, options('contacts'));

const Subscription = sequelize.define('subscriptions', {
  plan: { type: DataTypes.ENUM('free', 'pro') },
  seats: { type: DataTypes.INTEGER }
}, options('subscriptions'));

Contact.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });
Subscription.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

const models = [
  {
    slug: 'companies',
    model: Company,
    actions: [{ label: 'Verify', code: 'verify', target: ['item'], handler: (attrs, success) => success({ message: 'ok' }) }]
  },
  { slug: 'contacts', model: Contact },
  { slug: 'subscriptions', model: Subscription }
];


const DECLARED = {
  modelSettings: {
    companies: {
      singular_name: 'Company',
      plural_name: 'Companies',
      reference_fields: ['name'],
      list_view_fields: ['logo', 'name', 'mrr', { type: 'action', name: 'verify' }],
      fields: [
        { name: 'logo', display_type: 'image' },
        { name: 'mrr', display_name: 'MRR', display_type: 'currency', currency_code: 'USD', amounts_in_cents: true }
      ],
      actions: [{ code: 'verify', label: 'Verify', is_inline: true, inline_conf: { variant: 'primary', label: 'Verify' } }]
    },
    contacts: { singular_name: 'Contact', plural_name: 'Contacts' }
  },
  dashboards: [
    {
      name: 'Revenue',
      blocks: [
        { type: 'number', title: 'MRR', currency: 'usd', cents: true, query: async () => 123400, x: 0, y: 0, w: 4, h: 4 },
        { type: 'pie', title: 'Plans', query: () => ({ free: 3, pro: 2 }), x: 4, y: 0, w: 4, h: 8 }
      ]
    },
    { name: 'Customers', blocks: [{ type: 'list', title: 'Contacts', model: 'contacts', x: 0, y: 0, w: 12, h: 8 }] }
  ]
};

const bootstrapModels = async agent => {
  const res = await agent.get('/admin/api/app/bootstrap');
  expect(res.status).toBe(200);
  const bySlug = {};
  res.body.models.forEach(model => {
    bySlug[model.slug] = model;
  });
  return bySlug;
};

let warn;

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  warn.mockRestore();
});

afterAll(async () => {
  await sequelize.close();
});

describe('zero-config settings', () => {
  test('a name for the items and the columns are guessed from the fields', async () => {
    const { app, admin } = createApp({ models, store: backdesk.memoryStore() });
    const owner = await setupOwner(app, admin);
    const bySlug = await bootstrapModels(owner);

    expect(bySlug.companies.reference_fields).toEqual(['name']);
    expect(bySlug.contacts.reference_fields).toEqual(['firstname', 'lastname']);
    // Only enums and numbers: the id stays the label
    expect(bySlug.subscriptions.reference_fields).toEqual([]);

    // The token and the JSON block are not columns by default; nothing to hide means "every field"
    expect(bySlug.companies.list_view_fields.map(column => column.name)).toEqual(['id', 'name', 'logo', 'plan', 'mrr', 'created_at']);
    expect(bySlug.contacts.list_view_fields).toEqual([]);
    expect(bySlug.companies).toMatchObject({ singular_name: 'companies', fields: [], have_overview: false });
  });
});

describe('the "modelSettings", "dashboards", "name" and "logo" options', () => {
  test('model settings: what is declared wins, the rest is guessed, nothing is stored', async () => {
    const store = backdesk.memoryStore();
    const { app, admin } = createApp({ models, store, ...DECLARED });
    const owner = await setupOwner(app, admin);

    const bySlug = await bootstrapModels(owner);
    expect(bySlug.companies).toMatchObject({ singular_name: 'Company', plural_name: 'Companies', reference_fields: ['name'] });
    expect(bySlug.companies.list_view_fields.map(column => `${column.type}:${column.name}`)).toEqual(['field:logo', 'field:name', 'field:mrr', 'action:verify']);
    expect(bySlug.companies.fields.map(({ _id, ...field }) => field)).toEqual([
      { name: 'logo', display_type: 'image' },
      { name: 'mrr', display_name: 'MRR', display_type: 'currency', currency_code: 'USD', amounts_in_cents: true }
    ]);
    expect(bySlug.companies.actions[0]).toMatchObject({ code: 'verify', is_inline: true, inline_conf: { variant: 'primary', label: 'Verify' } });
    // What is not declared is guessed
    expect(bySlug.contacts).toMatchObject({ singular_name: 'Contact', reference_fields: ['firstname', 'lastname'] });
    expect(bySlug.subscriptions.singular_name).toBe('subscriptions');

    for (const type of ['model_settings', 'dashboard', 'grid_item']) {
      expect(await store.count(type, {})).toBe(0);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  test('dashboards: served from the code, with the same ids in every environment', async () => {
    const first = createApp({ models, store: backdesk.memoryStore(), ...DECLARED });
    const owner = await setupOwner(first.app, first.admin);

    const dashboards = (await owner.get('/admin/api/app/dashboards')).body.dashboards;
    expect(dashboards.map(d => [d.name, d.slug, d.order])).toEqual([['Revenue', 'revenue', 0], ['Customers', 'customers', 1]]);
    const revenue = dashboards[0];
    expect((await owner.get('/admin/api/app/dashboards/revenue')).body).toEqual({ dashboard: { _id: revenue._id, name: 'Revenue', slug: 'revenue' } });
    expect((await owner.get(`/admin/api/app/dashboards/${revenue._id}`)).body.dashboard.slug).toBe('revenue');

    const blocks = (await owner.get(`/admin/api/app/grid/dashboard/${revenue._id}`)).body.blocks;
    expect(blocks).toEqual([
      {
        _id: expect.stringMatching(/^[a-f0-9]{32}$/), type: 'chart', section: 'dashboard', section_id: revenue._id, parent_id: null, x: 0, y: 0, w: 4, h: 4,
        data: { title: 'MRR', description: '', chart_type: 'single_value', chart_currency: { currency_code: 'USD', amounts_in_cents: true } }
      },
      {
        _id: expect.stringMatching(/^[a-f0-9]{32}$/), type: 'chart', section: 'dashboard', section_id: revenue._id, parent_id: null, x: 4, y: 0, w: 4, h: 8,
        data: { title: 'Plans', description: '', chart_type: 'pie' }
      }
    ]);
    // The queries stay on the server
    expect(JSON.stringify(blocks)).not.toContain('query');
    const list = (await owner.get('/admin/api/app/grid/dashboard/customers')).body.blocks;
    expect(list[0]).toMatchObject({ type: 'datalist', data: { title: 'Contacts', datalist_model: 'contacts', filters: null } });

    // Another database, another boot: the same ids (links and role rules keep working)
    const elsewhere = createApp({ models, store: backdesk.memoryStore(), ...DECLARED });
    const again = await setupOwner(elsewhere.app, elsewhere.admin);
    expect((await again.get('/admin/api/app/dashboards')).body.dashboards).toEqual(dashboards);
    expect((await again.get(`/admin/api/app/grid/dashboard/${revenue._id}`)).body.blocks).toEqual(blocks);

    // The code changes: the next deploy shows it
    const next = createApp({
      models,
      store: backdesk.memoryStore(),
      dashboards: [{ name: 'Revenue (all)', slug: 'revenue', blocks: [DECLARED.dashboards[0].blocks[1]] }]
    });
    const later = await setupOwner(next.app, next.admin);
    expect((await later.get('/admin/api/app/dashboards')).body.dashboards).toEqual([{ _id: revenue._id, name: 'Revenue (all)', slug: 'revenue', order: 0 }]);
    expect((await later.get(`/admin/api/app/grid/dashboard/${revenue._id}`)).body.blocks.map(block => block.data.title)).toEqual(['Plans']);
  });

  test('a chart is a query of the host app: free query, checked result', async () => {
    const calls = [];
    const cachedCalls = [];
    const failures = [];
    const failing = () => {
      throw new Error('database is down');
    };
    const { app, admin } = createApp({
      models,
      store: backdesk.memoryStore(),
      dashboards: [{
        name: 'Charts',
        blocks: [
          { type: 'number', title: 'Number', query: async context => (calls.push(context), '42') },
          { type: 'objective', title: 'Objective', target: 100, refresh: 30, query: () => 60 },
          { type: 'number', title: 'Too fast', refresh: 1, query: () => 1 },
          { type: 'number', title: 'Cached', cache: 60, query: ({ timeframe }) => (cachedCalls.push(timeframe), cachedCalls.length) },
          { type: 'number', title: 'Cached failure', cache: 60, query: () => (failures.push(1), failures.length === 1 ? Promise.reject(new Error('once')) : 7) },
          { type: 'number', title: 'Not a pace', refresh: 'often', query: () => 1 },
          { type: 'pie', title: 'Pie', query: () => [{ key: 'pro', value: 2 }, { key: 'free', value: '3' }] },
          { type: 'ranking', title: 'Ranking', query: () => [{ key: 'Acme', value: 9, model: 'companies', id: 7 }, { key: 'Other', value: 1 }] },
          { type: 'line', title: 'Line', timeframes: true, timeframe: 'week', query: ({ timeframe }) => [{ key: new Date('2026-03-01T00:00:00Z'), value: 1 }, { key: timeframe, value: 2 }] },
          { type: 'bar', title: 'Bar', query: () => [{ key: 'Jan', paid: 3, due: 1 }, { key: 'Feb', paid: 4 }] },
          { type: 'map', title: 'Map', query: () => [{ lat: 48.85, lng: 2.35, value: 12 }, { lat: 40.7, lng: -74 }] },
          { type: 'number', title: 'Empty', query: () => null },
          { type: 'number', title: 'Wrong', query: () => [1, 2] },
          { type: 'pie', title: 'Wrong rows', query: () => [{ label: 'x', value: 1 }] },
          { type: 'line', title: 'No number', query: () => [{ key: 'Jan' }] },
          { type: 'number', title: 'Failing', query: failing }
        ]
      }]
    });
    const owner = await setupOwner(app, admin);
    const blocks = (await owner.get('/admin/api/app/grid/dashboard/charts')).body.blocks;
    const byTitle = {};
    blocks.forEach(block => {
      byTitle[block.data.title] = block;
    });
    const run = (title, body = {}) => owner.post(`/admin/api/app/blocks/${byTitle[title]._id}/query`).set(XHR).send(body);

    expect((await run('Number')).body).toEqual({ chart: { data: 42 } });
    // The query knows who asks
    expect(calls[0]).toEqual({ user: { _id: expect.any(String), email: OWNER.email, firstname: 'Olive', lastname: 'Owner', role: 'admin' }, timeframe: null, record: null });
    expect((await run('Objective')).body).toEqual({ chart: { data: 60 } });
    expect(byTitle.Objective.data.chart_objective).toBe(100);
    // Live charts: the pace of the refresh, 5 seconds at least
    expect(byTitle.Objective.data.chart_refresh).toBe(30);
    expect(byTitle['Too fast'].data.chart_refresh).toBe(5);
    expect(byTitle['Not a pace'].data.chart_refresh).toBeUndefined();
    expect(byTitle.Number.data.chart_refresh).toBeUndefined();
    expect(warn.mock.calls.map(call => call.join(' ')).filter(line => line.includes('"refresh"'))).toHaveLength(2);
    expect((await run('Pie')).body.chart.data).toEqual([{ key: 'pro', value: 2 }, { key: 'free', value: 3 }]);
    expect((await run('Ranking')).body.chart.data).toEqual([{ key: 'Acme', value: 9, item_model: 'companies', item_id: '7' }, { key: 'Other', value: 1 }]);
    expect((await run('Empty')).body).toEqual({ chart: { data: 0 } });

    // Time series: the default period of the block, or the one chosen in the selector
    expect(byTitle.Line.data).toMatchObject({ chart_show_timeframe_selector: true, chart_timeframe: 'week' });
    expect((await run('Line')).body.chart).toEqual({
      config: { xaxis: [{ dataKey: 'key' }], yaxis: [{ dataKey: 'value' }] },
      data: [{ key: '2026-03-01', value: 1 }, { key: 'week', value: 2 }]
    });
    expect((await run('Line', { timeframe: 'year' })).body.chart.data[1].key).toBe('year');
    expect((await run('Line', { timeframe: 'century' })).body.chart.data[1].key).toBe('week');
    // Several numbers per row: one series each
    expect((await run('Bar')).body.chart.config.yaxis).toEqual([{ dataKey: 'paid', name: 'paid' }, { dataKey: 'due', name: 'due' }]);
    expect((await run('Map')).body.chart.data).toEqual([{ coords: [48.85, 2.35], count: 12 }, { coords: [40.7, -74], count: 1 }]);

    // `cache`: one run for everybody during that time, per period; a failure is not kept
    const cachedRuns = await Promise.all([run('Cached'), run('Cached'), run('Cached')]);
    expect(cachedRuns.map(res => res.body.chart.data)).toEqual([1, 1, 1]);
    expect((await run('Cached', { timeframe: 'year' })).body.chart.data).toBe(1);
    expect(cachedCalls).toHaveLength(1);
    const silenced = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect((await run('Cached failure')).status).toBe(500);
    expect((await run('Cached failure')).body).toEqual({ chart: { data: 7 } });
    silenced.mockRestore();

    // A result of the wrong shape says what is expected
    for (const [title, expected] of [['Wrong', 'expects a number'], ['Wrong rows', 'needs a "key"'], ['No number', 'at least one number']]) {
      const res = await run(title);
      expect(res.status).toBe(500);
      expect(res.body.code).toBe('invalid_result');
      expect(res.body.message).toContain(expected);
    }
    // A query that throws: logged on the server, nothing of the error reaches the browser
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const failed = await run('Failing');
    expect(failed.status).toBe(500);
    expect(failed.body.code).toBe('query_failed');
    expect(JSON.stringify(failed.body)).not.toContain('database is down');
    expect(error.mock.calls[0].join(' ')).toContain('database is down');
    error.mockRestore();

    expect((await owner.post('/admin/api/app/blocks/nope/query').set(XHR).send({})).status).toBe(404);
  });

  test('the position of a block is optional: blocks flow in rows of 12 columns', async () => {
    const { layoutBlocks } = require('../src/app/blocks');
    const block = (type, extra = {}) => ({ type, ...extra });
    const positions = blocks => layoutBlocks(blocks).map(b => [b.x, b.y, b.w, b.h]);

    // Default sizes: 4 numbers on a row, then a line next to a pie, then a list on its own row
    expect(positions([
      block('number'), block('number'), block('number'), block('objective'),
      block('line'), block('pie'),
      block('list')
    ])).toEqual([
      [0, 0, 3, 4], [3, 0, 3, 4], [6, 0, 3, 4], [9, 0, 3, 4],
      [0, 4, 8, 9], [8, 4, 4, 9],
      [0, 13, 12, 10]
    ]);

    // A width is enough; what does not fit starts a new row, below the tallest block of the row
    expect(positions([block('bar', { w: 6, h: 5 }), block('bar', { w: 6, h: 8 }), block('bar', { w: 7 })])).toEqual([[0, 0, 6, 5], [6, 0, 6, 8], [0, 8, 7, 9]]);

    // Blocks placed by hand keep their place, the others go below
    expect(positions([block('pie', { x: 8, y: 0, w: 4, h: 6 }), block('number'), block('number', { x: 30, y: 2 })]))
      .toEqual([[8, 0, 4, 6], [0, 6, 3, 4], [9, 2, 3, 4]]);

    // Through the option
    const query = () => 1;
    const { app, admin } = createApp({
      models,
      store: backdesk.memoryStore(),
      dashboards: [{
        name: 'Auto',
        blocks: [{ type: 'number', title: 'A', query }, { type: 'pie', title: 'B', w: 9, query }, { type: 'number', title: 'C', query }]
      }]
    });
    const owner = await setupOwner(app, admin);
    const blocks = (await owner.get('/admin/api/app/grid/dashboard/auto')).body.blocks;
    expect(blocks.map(b => [b.data.title, b.x, b.y, b.w, b.h])).toEqual([['A', 0, 0, 3, 4], ['B', 3, 0, 9, 9], ['C', 0, 9, 3, 4]]);
  });

  test('overview page of a model: charts, lists and groups of fields of the record', async () => {
    const { app, admin } = createApp({
      models,
      store: backdesk.memoryStore(),
      modelSettings: {
        companies: {
          overview: [
            { type: 'fields', title: 'Identity', fields: ['name', 'plan', 'nope'] },
            // The query of an overview chart receives the record that is displayed
            { type: 'number', title: 'Contacts', query: ({ record }) => (record ? Number(record.id) * 2 : -1) },
            { type: 'list', title: 'Subscriptions', model: 'subscriptions' },
            { type: 'fields', title: 'Empty', fields: [] }
          ]
        }
      }
    });
    const owner = await setupOwner(app, admin);
    const bySlug = await bootstrapModels(owner);
    expect(bySlug.companies.have_overview).toBe(true);
    expect(bySlug.contacts.have_overview).toBe(false);

    const blocks = (await owner.get('/admin/api/app/grid/model_overview/companies')).body.blocks;
    const top = blocks.filter(block => block.parent_id === null);
    expect(top.map(b => [b.type, b.data.title, b.x, b.y, b.w, b.h])).toEqual([
      // A group of fields: a wrapper as tall as its fields
      ['wrapper', 'Identity', 0, 0, 6, 6],
      ['chart', 'Contacts', 6, 0, 3, 4],
      ['datalist', 'Subscriptions', 0, 6, 12, 10]
    ]);
    const fields = blocks.filter(block => block.parent_id === top[0]._id);
    expect(fields.map(b => [b.type, b.data.field_name, b.y, b.w])).toEqual([['field', 'name', 0, 12], ['field', 'plan', 2, 12]]);
    expect(blocks.every(block => block.section === 'model_overview' && block.section_id === 'companies')).toBe(true);
    expect((await owner.get('/admin/api/app/grid/model_overview/contacts')).body.blocks).toEqual([]);

    const messages = warn.mock.calls.map(call => call.join(' '));
    expect(messages.some(message => message.includes('overview[0]: unknown field "nope"'))).toBe(true);
    expect(messages.some(message => message.includes('overview[3]: a "fields" block needs'))).toBe(true);

    const contacts = top[1];
    const run = body => owner.post(`/admin/api/app/blocks/${contacts._id}/query`).set(XHR).send(body);
    expect((await run({ record_id: '21' })).body).toEqual({ chart: { data: 42 } });
    expect((await run({})).body).toEqual({ chart: { data: -1 } });
  });

  test('name and logo of the admin panel', async () => {
    const logo = 'data:image/png;base64,iVBORw0KGgo=';
    const { app, admin } = createApp({ models, store: backdesk.memoryStore(), name: 'Acme back-office', logo });
    const owner = await setupOwner(app, admin);
    expect((await request(app).get('/admin/api/auth/status')).body.app).toEqual({ name: 'Acme back-office', thumbnail: logo });
    expect((await owner.get('/admin/api/app/bootstrap')).body.app).toMatchObject({ name: 'Acme back-office', thumbnail: logo });

    // Not a picture: reported, ignored
    const other = createApp({ models, store: backdesk.memoryStore(), logo: 'javascript:alert(1)' });
    await other.admin.backdesk.ready;
    expect((await request(other.app).get('/admin/api/auth/status')).body.app).toEqual({ name: 'Admin', thumbnail: null });
    expect(warn.mock.calls.some(call => call.join(' ').includes('"logo" option must be'))).toBe(true);
  });

  test('what is wrong is reported and skipped, the app still boots', async () => {
    const store = backdesk.memoryStore();
    const { app, admin } = createApp({
      models,
      store,
      modelSettings: {
        companies: {
          singular_name: { $ne: '' },
          reference_fields: ['name', 'nope'],
          list_view_fields: 'name',
          fields: [{ name: 'mrr', display_type: 'sparkline' }, { name: 'ghost', display_type: 'image' }, null],
          actions: [{ code: 'ghost', is_inline: true }],
          overview: 'nope'
        },
        ghosts: { singular_name: 'Ghost' },
        contacts: 'nope'
      },
      dashboards: [
        { blocks: [] },
        null,
        {
          name: 'Mixed',
          blocks: [
            { type: 'number', title: 'Ok', query: () => 1, x: 0, y: 0, w: 3, h: 4 },
            { type: 'list', title: 'Unknown model', model: 'ghosts' },
            { type: 'sparkline', title: 'Unknown type', query: () => 1 },
            { type: 'pie', query: () => [] },
            { type: 'pie', title: 'No query' },
            { type: 'objective', title: 'No target', query: () => 1 },
            { type: 'fields', title: 'Not in a dashboard', fields: ['name'] },
            { type: 'list', title: 'Bad filters', model: 'companies', filters: { operator: 'and', list: [{ field: '$where', operator: 'is', value: 1 }] } },
            'nope'
          ]
        },
        { name: 'mixed', blocks: [] }
      ],
      defaults: {},
      charts: []
    });
    expect(await admin.backdesk.ready).toBe(true);
    const owner = await setupOwner(app, admin);

    const bySlug = await bootstrapModels(owner);
    expect(bySlug.companies).toMatchObject({ singular_name: 'companies', reference_fields: ['name'], have_overview: false });
    // Not a list of columns: the guessed ones
    expect(bySlug.companies.list_view_fields).toHaveLength(6);
    expect(bySlug.companies.fields.map(({ _id, ...field }) => field)).toEqual([{ name: 'mrr' }]);
    expect(bySlug.contacts.singular_name).toBe('contacts');

    const dashboards = (await owner.get('/admin/api/app/dashboards')).body.dashboards;
    expect(dashboards.map(d => d.name)).toEqual(['Mixed']);
    const blocks = (await owner.get(`/admin/api/app/grid/dashboard/${dashboards[0]._id}`)).body.blocks;
    expect(blocks.map(block => block.data.title)).toEqual(['Ok']);

    const messages = warn.mock.calls.map(call => call.join(' '));
    ['unknown field "nope"', 'unknown display_type "sparkline"', 'unknown field "ghost"', 'unknown action "ghost"', 'modelSettings.ghosts: unknown model',
      'modelSettings.contacts must be an object', 'list_view_fields: no valid column', 'overview must be an array', 'dashboards[0]', 'dashboards[1]',
      'blocks[1]: unknown model "ghosts"', 'blocks[2]: unknown type "sparkline"', 'blocks[3]: a block needs a "title"', 'blocks[4]: a "pie" block needs a "query"',
      'blocks[5]: an "objective" block needs a "target"', 'blocks[6]: "fields" blocks only exist in the overview', 'blocks[7]: invalid "filters"', 'blocks[8]: a block is an object',
      'already has the slug "mixed"', 'The "defaults" option is gone', 'The "charts" option is gone'].forEach(expected => {
      expect(messages.some(message => message.includes(expected))).toBe(true);
    });

    // Not objects at all
    const other = createApp({ models, store: backdesk.memoryStore(), modelSettings: 'nope', dashboards: 'nope' });
    expect(await other.admin.backdesk.ready).toBe(true);
    expect(warn.mock.calls.some(call => call.join(' ').includes('"dashboards" option must be an array'))).toBe(true);
  });
});
