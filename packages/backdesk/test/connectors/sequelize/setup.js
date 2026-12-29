// Test database of the Sequelize connector: SQLite in memory.
// The model names differ from the table names and some attributes from their columns, on purpose.
const { Sequelize, DataTypes } = require('sequelize');
const dayjs = require('../../../src/dates');

const connector = require('../../../src/connectors/sequelize');

const defineModels = sequelize => {
  const Customer = sequelize.define('Customer', {
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, validate: { isEmail: true } },
    plan: { type: DataTypes.ENUM('free', 'pro', 'enterprise'), defaultValue: 'free' },
    mrr: { type: DataTypes.INTEGER },
    isVerified: { type: DataTypes.BOOLEAN, field: 'is_verified' },
    signupDate: { type: DataTypes.DATE, field: 'signup_date' },
    trialEndsOn: { type: DataTypes.DATEONLY, field: 'trial_ends_on' },
    notes: { type: DataTypes.TEXT },
    metadata: { type: DataTypes.JSON },
    lat: { type: DataTypes.FLOAT },
    lng: { type: DataTypes.FLOAT },
    displayName: {
      type: DataTypes.VIRTUAL,
      get() {
        return `${this.getDataValue('name')} (${this.getDataValue('plan')})`;
      }
    }
  }, { tableName: 'customers', timestamps: false });

  const Invoice = sequelize.define('Invoice', {
    number: { type: DataTypes.STRING, unique: true },
    total: { type: DataTypes.INTEGER },
    status: { type: DataTypes.ENUM('paid', 'open', 'refunded', 'void') },
    issuedOn: { type: DataTypes.DATEONLY, field: 'issued_on' },
    paidAt: { type: DataTypes.DATE, field: 'paid_at' },
    customerId: { type: DataTypes.INTEGER, field: 'customer_id' }
  }, { tableName: 'invoices', timestamps: false });

  // Composite primary key
  const Membership = sequelize.define('Membership', {
    customerId: { type: DataTypes.INTEGER, primaryKey: true, field: 'customer_id' },
    code: { type: DataTypes.STRING, primaryKey: true },
    label: { type: DataTypes.STRING }
  }, { tableName: 'memberships', timestamps: false });

  const Event = sequelize.define('Event', {
    name: { type: DataTypes.STRING },
    happenedAt: { type: DataTypes.DATE, field: 'happened_at' },
    happenedOn: { type: DataTypes.DATEONLY, field: 'happened_on' }
  }, { tableName: 'events', timestamps: false });

  // No constraint: an invoice can reference a deleted customer
  Invoice.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer', constraints: false });
  Customer.hasMany(Invoice, { foreignKey: 'customerId', as: 'invoices', constraints: false });
  Membership.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

  return { Customer, Invoice, Membership, Event };
};

const utc = date => new Date(`${date}Z`);

const seed = async ({ Customer, Invoice, Membership, Event }) => {
  await Customer.bulkCreate([
    { id: 1, name: 'Acme Corp', email: 'acme@example.com', plan: 'pro', mrr: 5000, isVerified: true, signupDate: utc('2024-01-15T10:00:00'), trialEndsOn: null, notes: 'VIP customer', metadata: { source: 'ads' }, lat: 48.86, lng: 2.35 },
    { id: 2, name: 'Globex', email: 'hello@globex.io', plan: 'enterprise', mrr: 20000, isVerified: true, signupDate: utc('2024-02-20T08:30:00'), trialEndsOn: null, notes: null, lat: 48.86, lng: 2.35 },
    { id: 3, name: 'Initech', email: 'contact@initech.com', plan: 'free', mrr: 0, isVerified: false, signupDate: utc('2024-02-25T23:30:00'), trialEndsOn: '2024-03-10', notes: '', lat: 40.71, lng: -74.01 },
    { id: 4, name: '100% Organic', email: 'organic@food.com', plan: 'free', mrr: 0, isVerified: false, signupDate: utc('2024-03-05T12:00:00'), trialEndsOn: '2024-03-19', notes: 'under_score' },
    { id: 5, name: 'Umbrella_Corp', email: 'info@umbrella.com', plan: 'pro', mrr: 7500, isVerified: true, signupDate: utc('2024-03-10T12:00:00'), trialEndsOn: null, notes: 'a_b' },
    { id: 6, name: 'John Doe Ltd', email: 'john@doe.com', plan: 'pro', mrr: null, isVerified: null, signupDate: null, trialEndsOn: null, notes: 'axb' }
  ]);

  await Invoice.bulkCreate([
    { id: 1, number: 'INV-001', customerId: 1, total: 1000, status: 'paid', issuedOn: '2024-01-10', paidAt: utc('2024-01-11T12:00:00') },
    { id: 2, number: 'INV-002', customerId: 1, total: 2000, status: 'paid', issuedOn: '2024-01-25', paidAt: utc('2024-01-26T12:00:00') },
    // A Sunday, then the Monday after
    { id: 3, number: 'INV-003', customerId: 2, total: 5000, status: 'paid', issuedOn: '2024-03-03', paidAt: utc('2024-03-04T12:00:00') },
    { id: 4, number: 'INV-004', customerId: 2, total: 7000, status: 'open', issuedOn: '2024-03-04', paidAt: null },
    { id: 5, number: 'INV-005', customerId: 3, total: 500, status: 'refunded', issuedOn: '2024-03-15', paidAt: utc('2024-03-16T12:00:00') },
    { id: 6, number: 'INV-006', customerId: null, total: 300, status: 'open', issuedOn: '2025-01-02', paidAt: null },
    // Customer deleted since
    { id: 7, number: 'INV-007', customerId: 999, total: 100, status: 'void', issuedOn: '2025-01-20', paidAt: null }
  ]);

  await Membership.bulkCreate([
    { customerId: 1, code: 'gold', label: 'Gold member' },
    { customerId: 1, code: 'beta', label: 'Beta tester' },
    { customerId: 2, code: 'gold', label: 'Gold member' },
    { customerId: 3, code: 'a b/c', label: 'Special characters' }
  ]);

  const at = date => ({ happenedAt: date.toDate(), happenedOn: date.format('YYYY-MM-DD') });
  await Event.bulkCreate([
    { id: 1, name: 'today', ...at(dayjs()) },
    { id: 2, name: 'yesterday', ...at(dayjs().subtract(1, 'day').startOf('day').add(12, 'hours')) },
    { id: 3, name: 'previous_week', ...at(dayjs().subtract(1, 'week').startOf('week').add(3, 'days').add(12, 'hours')) },
    { id: 4, name: 'previous_month', ...at(dayjs().subtract(1, 'month').startOf('month').add(14, 'days').add(12, 'hours')) },
    { id: 5, name: 'previous_year', ...at(dayjs().subtract(1, 'year').startOf('year').add(180, 'days').add(12, 'hours')) },
    { id: 6, name: 'old', ...at(dayjs().subtract(3, 'year').startOf('year').add(180, 'days').add(12, 'hours')) },
    { id: 7, name: 'future', ...at(dayjs().add(3, 'day').startOf('day').add(12, 'hours')) },
    { id: 8, name: 'never', happenedAt: null, happenedOn: null }
  ]);
};

// Opens a fresh database with its connector api. `logs` receives every SQL query
const createContext = async () => {
  const logs = [];
  // BACKDESK_TEST_DB=postgres://user@host:port/db (or mysql://…) runs the same tests on a real server
  const sequelize = process.env.BACKDESK_TEST_DB
    ? new Sequelize(process.env.BACKDESK_TEST_DB, { logging: sql => logs.push(sql) })
    : new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: sql => logs.push(sql) });
  const db = defineModels(sequelize);
  await sequelize.sync({ force: true });
  await seed(db);
  // The seed gives its ids: PostgreSQL sequences must be told where to go on from
  if (sequelize.getDialect() === 'postgres') {
    for (const model of Object.values(db)) {
      if (model.rawAttributes.id && model.rawAttributes.id.autoIncrement) {
        const table = model.getTableName();
        await sequelize.query(`SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1))`);
      }
    }
  }
  logs.length = 0;

  const actionCalls = [];
  const { Op } = Sequelize;
  const _conf = {
    devMode: true,
    models: [
      {
        slug: 'customers',
        model: db.Customer,
        options: { canCreate: true, canUpdate: true, canDelete: true },
        segments: [
          { code: 'paying', label: 'Paying', query: { mrr: { [Op.gt]: 0 } } },
          { code: 'big', label: 'Big', query: () => ({ mrr: { [Op.gte]: 7500 } }) }
        ],
        actions: [
          { code: 'verify', label: 'Verify', target: ['item', 'bulk'], filter: item => !item.isVerified, handler: (attrs, success) => { actionCalls.push(attrs); success({}); } },
          { code: 'archive', label: 'Archive', target: ['item'], handler: (attrs, success) => success({}) }
        ]
      },
      { slug: 'invoices', model: db.Invoice, actions: [], segments: [] },
      { slug: 'memberships', model: db.Membership },
      { slug: 'events', model: db.Event }
    ]
  };

  return { sequelize, db, _conf, api: connector(_conf), logs, actionCalls };
};

// Calls an Express handler (req, res) with plain objects and resolves with { status, body }
const invoke = (handler, { params = {}, query = {}, headers = {}, body = {} } = {}) => {
  return new Promise((resolve, reject) => {
    let statusCode = 200;
    let done = false;
    const finish = payload => {
      if (done) {
        return reject(new Error('The handler answered twice'));
      }
      done = true;
      resolve({ status: statusCode, body: typeof payload === 'undefined' ? null : payload });
    };
    const req = { method: 'GET', params, query, headers, body, ip: '' };
    const res = {
      status(code) {
        statusCode = code;
        return res;
      },
      json(payload) {
        // Same serialization as Express
        finish(typeof payload === 'undefined' ? undefined : JSON.parse(JSON.stringify(payload)));
        return res;
      }
    };
    Promise.resolve()
      .then(() => handler(req, res))
      .catch(reject);
  });
};

const filters = (list, operator = 'and') => ({ operator, list });
const rule = (field, operator, value) => (typeof value === 'undefined' ? { field, operator } : { field, operator, value });

module.exports = { createContext, invoke, filters, rule };
