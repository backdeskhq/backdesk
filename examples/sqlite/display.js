// What the admin panel looks like: the settings of the models (names, columns, how the fields are shown) and three
// dashboards. Like the users, they are declared here, so they are the same in dev, staging and production. There is no
// editor in the app: this file is the only place to change them.

// Models settings ----------------------------------------------------------------------------------------------------

// Amounts are stored in cents
const usd = (name, display_name) => ({ name, display_name, display_type: 'currency', currency_code: 'USD', amounts_in_cents: true });

const modelSettings = {
  companies: {
    singular_name: 'Company',
    plural_name: 'Companies',
    // The name of a company wherever it is referenced: lists, relations, activity feed
    reference_fields: ['name'],
    list_view_fields: ['logo', 'name', 'plan', 'status', 'mrr', 'seats', 'industry', 'country', 'created_at'],
    fields: [
      { name: 'logo', display_type: 'image' },
      usd('mrr', 'MRR'),
      { name: 'is_verified', display_name: 'Verified' },
      { name: 'trial_ends_on', display_name: 'Trial ends on' },
      { name: 'lat', display_name: 'Latitude' },
      { name: 'lng', display_name: 'Longitude' }
    ]
  },
  users: {
    singular_name: 'User',
    plural_name: 'Users',
    reference_fields: ['firstname', 'lastname'],
    list_view_fields: ['avatar', 'firstname', 'lastname', 'email', 'company_id', 'role', 'is_active', 'last_seen_at'],
    fields: [
      { name: 'avatar', display_type: 'image' },
      { name: 'firstname', display_name: 'First name' },
      { name: 'lastname', display_name: 'Last name' },
      { name: 'is_active', display_name: 'Active' },
      { name: 'has_2fa', display_name: '2FA enabled' },
      { name: 'last_seen_at', display_name: 'Last seen' },
      { name: 'company_id', display_name: 'Company' }
    ]
  },
  subscriptions: {
    singular_name: 'Subscription',
    plural_name: 'Subscriptions',
    reference_fields: ['plan', 'billing_cycle'],
    list_view_fields: ['company_id', 'plan', 'billing_cycle', 'seats', 'mrr', 'status', 'started_at', 'renews_on'],
    fields: [
      usd('seat_price', 'Seat price'),
      usd('mrr', 'MRR'),
      { name: 'company_id', display_name: 'Company' }
    ]
  },
  invoices: {
    singular_name: 'Invoice',
    plural_name: 'Invoices',
    reference_fields: ['number'],
    list_view_fields: ['number', 'company_id', 'total', 'status', 'payment_method', 'issued_on', 'due_on'],
    fields: [
      usd('amount', 'Amount'),
      usd('tax', 'Tax'),
      usd('total', 'Total'),
      { name: 'pdf_size', display_name: 'PDF size', display_type: 'bytes' },
      { name: 'company_id', display_name: 'Company' },
      { name: 'subscription_id', display_name: 'Subscription' }
    ]
  },
  tickets: {
    singular_name: 'Ticket',
    plural_name: 'Tickets',
    reference_fields: ['subject'],
    // The "Resolve" action is a button in the list
    list_view_fields: ['subject', 'company_id', 'user_id', 'category', 'priority', 'status', 'created_at', { type: 'action', name: 'resolve' }],
    fields: [
      { name: 'company_id', display_name: 'Company' },
      { name: 'user_id', display_name: 'Requester' },
      { name: 'first_response_at', display_name: 'First response' },
      // A JSON column that holds a list of texts: shown and edited as labels
      { name: 'tags', display_type: 'tags' }
    ],
    actions: [{ code: 'resolve', label: 'Resolve', is_inline: true, inline_conf: { variant: 'primary', label: 'Resolve' } }]
  }
};

// Dashboards ---------------------------------------------------------------------------------------------------------

// A chart is a `query` function: any query of yours, here with Sequelize. Only the shape of what it returns is
// checked: a number, [{ key, value }], [{ lat, lng, value }]… The position of a block is optional: [x, y, w, h] on a
// grid of 12 columns, or nothing and the blocks flow in rows.
const at = (block, [x, y, w, h]) => ({ ...block, x, y, w, h });
const where = (...list) => ({ operator: 'and', list });
const is = (field, value) => ({ field, operator: 'is', value });

const getDashboards = ({ db, Sequelize }) => {
  const { fn, col, literal, Op } = Sequelize;
  const { companies, users, subscriptions, invoices, tickets } = db;

  // [{ key, value }] per value of a field, biggest first
  const byField = (model, field, { sum = null, where: condition = {}, limit = 10 } = {}) => model.findAll({
    attributes: [[col(field), 'key'], [sum ? fn('sum', col(sum)) : fn('count', col('id')), 'value']],
    where: condition,
    group: [field],
    order: [[literal('value'), 'DESC']],
    limit,
    raw: true
  });

  // [{ key, value }] per day, week, month or year (SQLite: strftime)
  const PERIODS = { day: '%Y-%m-%d', week: '%Y week %W', month: '%Y-%m', year: '%Y' };
  const perPeriod = (model, dateField, timeframe, { sum = null, where: condition = {} } = {}) => model.findAll({
    attributes: [[fn('strftime', PERIODS[timeframe] || PERIODS.month, col(dateField)), 'key'], [sum ? fn('sum', col(sum)) : fn('count', col('id')), 'value']],
    where: condition,
    group: [literal('key')],
    order: [[literal('key'), 'ASC']],
    raw: true
  });

  // The 10 companies with the most (or the biggest sum of) records of another model: rows link to the company
  const topCompanies = async (model, { sum = null } = {}) => {
    const rows = await model.findAll({
      attributes: ['company_id', [sum ? fn('sum', col(sum)) : fn('count', col('id')), 'value']],
      group: ['company_id'],
      order: [[literal('value'), 'DESC']],
      limit: 10,
      raw: true
    });
    const names = await companies.findAll({ attributes: ['id', 'name'], where: { id: rows.map(row => row.company_id) }, raw: true });
    return rows.map(row => ({
      key: (names.find(company => company.id === row.company_id) || {}).name || `#${row.company_id}`,
      value: row.value,
      model: 'companies',
      id: row.company_id
    }));
  };

  const usd = { currency: 'USD', cents: true };
  const active = { status: { [Op.ne]: 'canceled' } };

  return [
    {
      name: 'Revenue',
      blocks: [
        at({ type: 'number', title: 'MRR', ...usd, query: () => companies.sum('mrr') }, [0, 0, 3, 4]),
        at({ type: 'number', title: 'Paying customers', query: () => subscriptions.count({ where: active }) }, [3, 0, 3, 4]),
        at({ type: 'number', title: 'Past due', ...usd, query: () => invoices.sum('total', { where: { status: 'past_due' } }) }, [6, 0, 3, 4]),
        at({ type: 'objective', title: 'MRR objective', target: 35000000, ...usd, query: () => companies.sum('mrr') }, [9, 0, 3, 4]),
        at({
          type: 'line', title: 'Invoices paid', ...usd, timeframes: true,
          query: ({ timeframe }) => perPeriod(invoices, 'issued_on', timeframe, { sum: 'total', where: { status: 'paid' } })
        }, [0, 4, 8, 9]),
        // `cache`: the query runs once a minute, whoever looks at the dashboard
        at({ type: 'pie', title: 'MRR by plan', ...usd, cache: 60, query: () => byField(subscriptions, 'plan', { sum: 'mrr', where: active }) }, [8, 4, 4, 9]),
        at({ type: 'ranking', title: 'Top customers by revenue', ...usd, query: () => topCompanies(invoices, { sum: 'total' }) }, [0, 13, 5, 10]),
        at({ type: 'list', title: 'Past due invoices', model: 'invoices', filters: where(is('status', 'past_due')) }, [5, 13, 7, 10])
      ]
    },
    {
      name: 'Customers',
      // No position here: the blocks are placed in rows, in this order
      blocks: [
        { type: 'number', title: 'Customers', query: () => companies.count({ where: { status: { [Op.ne]: 'churned' } } }) },
        { type: 'number', title: 'Trials in progress', query: () => companies.count({ where: { status: 'trialing' } }) },
        { type: 'number', title: 'Seats', query: () => companies.sum('seats') },
        { type: 'number', title: 'Churned', query: () => companies.count({ where: { status: 'churned' } }) },
        { type: 'bar', title: 'Signups', timeframes: true, query: ({ timeframe }) => perPeriod(companies, 'created_at', timeframe) },
        { type: 'pie', title: 'Customers by plan', query: () => byField(companies, 'plan') },
        { type: 'pie', title: 'Customers by industry', h: 10, query: () => byField(companies, 'industry') },
        { type: 'pie', title: 'Customers by country', h: 10, query: () => byField(companies, 'country', { limit: 8 }) },
        { type: 'ranking', title: 'Companies with the most users', w: 4, query: () => topCompanies(users) },
        {
          type: 'map', title: 'Customers around the world', h: 11,
          query: () => companies.findAll({ attributes: ['lat', 'lng'], where: { lat: { [Op.ne]: null }, lng: { [Op.ne]: null } }, raw: true })
        }
      ]
    },
    {
      name: 'Support',
      blocks: [
        // `refresh`: a live chart, its query runs again every 15 seconds while the page is open
        at({ type: 'number', title: 'Open tickets', refresh: 15, query: () => tickets.count({ where: { status: { [Op.ne]: 'solved' } } }) }, [0, 0, 3, 4]),
        at({
          type: 'number', title: 'Urgent tickets open',
          query: () => tickets.count({ where: { priority: 'urgent', status: { [Op.ne]: 'solved' } } })
        }, [3, 0, 3, 4]),
        at({
          type: 'number', title: 'Customer satisfaction (out of 5)',
          query: async () => Math.round((await tickets.aggregate('satisfaction', 'avg')) * 10) / 10
        }, [6, 0, 3, 4]),
        at({ type: 'number', title: 'Tickets solved', query: () => tickets.count({ where: { status: 'solved' } }) }, [9, 0, 3, 4]),
        at({ type: 'bar', title: 'Tickets', timeframes: true, query: ({ timeframe }) => perPeriod(tickets, 'created_at', timeframe) }, [0, 4, 6, 9]),
        at({ type: 'pie', title: 'Tickets by status', query: () => byField(tickets, 'status') }, [6, 4, 3, 9]),
        at({ type: 'pie', title: 'Tickets by priority', query: () => byField(tickets, 'priority') }, [9, 4, 3, 9]),
        at({ type: 'ranking', title: 'Customers with the most tickets', query: () => topCompanies(tickets) }, [0, 13, 5, 10]),
        at({ type: 'list', title: 'Tickets waiting for an answer', model: 'tickets', filters: where(is('status', 'open')) }, [5, 13, 7, 10])
      ]
    }
  ];
};

// The "Overview" tab of a company. Its queries receive the record that is displayed.
const getCompanyOverview = ({ db, Sequelize }) => {
  const { fn, col, literal } = Sequelize;
  const { users, invoices, tickets } = db;
  return [
    { type: 'fields', title: 'Account', fields: ['name', 'plan', 'status', 'mrr', 'seats'] },
    { type: 'fields', title: 'Profile', fields: ['industry', 'country', 'created_at'] },
    { type: 'number', title: 'Users', query: ({ record }) => users.count({ where: { company_id: record.id } }) },
    { type: 'number', title: 'Open tickets', query: ({ record }) => tickets.count({ where: { company_id: record.id, status: 'open' } }) },
    {
      type: 'number', title: 'Invoiced', currency: 'USD', cents: true,
      query: ({ record }) => invoices.sum('total', { where: { company_id: record.id, status: 'paid' } })
    },
    // A list about this company: "{record.id}" is the id of the record that is displayed
    {
      type: 'list', title: 'Its invoices', model: 'invoices',
      filters: { operator: 'and', list: [{ field: 'company_id', operator: 'is', value: '{record.id}' }] }
    },
    {
      type: 'bar', title: 'Invoices paid per month', currency: 'USD', cents: true, w: 12, h: 8,
      query: ({ record }) => invoices.findAll({
        attributes: [[fn('strftime', '%Y-%m', col('issued_on')), 'key'], [fn('sum', col('total')), 'value']],
        where: { company_id: record.id, status: 'paid' },
        group: [literal('key')],
        order: [[literal('key'), 'ASC']],
        raw: true
      })
    }
  ];
};

// ({ db, Sequelize }) -> the `modelSettings` and `dashboards` options
module.exports = database => ({
  modelSettings: { ...modelSettings, companies: { ...modelSettings.companies, overview: getCompanyOverview(database) } },
  dashboards: getDashboards(database)
});
