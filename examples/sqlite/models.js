// Models of Orvana, a fictional project management SaaS: companies (the customers), their users, subscriptions,
// invoices and support tickets. Amounts are in cents (USD).
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');

// DEMO_DB: another SQLite file (a second demo next to the first one, a throwaway database for a test)
const DB_PATH = process.env.DEMO_DB ? path.resolve(process.env.DEMO_DB) : path.join(__dirname, 'demo.sqlite');

// One database per file: the demo uses a single one, the public demo (public.js) one per visitor
const createDatabase = dbPath => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbPath,
    logging: false
  });

  const options = tableName => ({ tableName, timestamps: false });

  const Companies = sequelize.define('companies', {
    name: { type: DataTypes.STRING },
    // Generated picture (initials), as a data URL: nothing is loaded from another server
    logo: { type: DataTypes.TEXT },
    industry: { type: DataTypes.ENUM('Software', 'Fintech', 'Healthcare', 'E-commerce', 'Education', 'Media', 'Logistics', 'Real estate', 'Consulting', 'Nonprofit') },
    size: { type: DataTypes.ENUM('1-10', '11-50', '51-200', '201-1000', '1000+') },
    plan: { type: DataTypes.ENUM('free', 'starter', 'pro', 'enterprise') },
    status: { type: DataTypes.ENUM('trialing', 'active', 'past_due', 'churned') },
    // Monthly recurring revenue, in cents
    mrr: { type: DataTypes.INTEGER },
    seats: { type: DataTypes.INTEGER },
    country: { type: DataTypes.STRING },
    city: { type: DataTypes.STRING },
    lat: { type: DataTypes.FLOAT },
    lng: { type: DataTypes.FLOAT },
    is_verified: { type: DataTypes.BOOLEAN },
    trial_ends_on: { type: DataTypes.DATEONLY },
    metadata: { type: DataTypes.JSON },
    created_at: { type: DataTypes.DATE }
  }, options('companies'));

  const Users = sequelize.define('users', {
    firstname: { type: DataTypes.STRING },
    lastname: { type: DataTypes.STRING },
    email: { type: DataTypes.STRING },
    avatar: { type: DataTypes.TEXT },
    job_title: { type: DataTypes.STRING },
    role: { type: DataTypes.ENUM('owner', 'admin', 'member', 'guest') },
    is_active: { type: DataTypes.BOOLEAN },
    has_2fa: { type: DataTypes.BOOLEAN },
    last_seen_at: { type: DataTypes.DATE },
    created_at: { type: DataTypes.DATE }
  }, options('users'));

  const Subscriptions = sequelize.define('subscriptions', {
    plan: { type: DataTypes.ENUM('starter', 'pro', 'enterprise') },
    billing_cycle: { type: DataTypes.ENUM('monthly', 'yearly') },
    seats: { type: DataTypes.INTEGER },
    // Price of a seat per month, in cents
    seat_price: { type: DataTypes.INTEGER },
    // Monthly recurring revenue, in cents
    mrr: { type: DataTypes.INTEGER },
    status: { type: DataTypes.ENUM('active', 'past_due', 'canceled') },
    started_at: { type: DataTypes.DATE },
    renews_on: { type: DataTypes.DATEONLY },
    canceled_at: { type: DataTypes.DATE },
    cancel_reason: { type: DataTypes.ENUM('too_expensive', 'missing_features', 'switched_to_competitor', 'company_closed', 'other') }
  }, options('subscriptions'));

  const Invoices = sequelize.define('invoices', {
    number: { type: DataTypes.STRING },
    status: { type: DataTypes.ENUM('paid', 'open', 'past_due', 'refunded', 'void') },
    // Amounts in cents
    amount: { type: DataTypes.INTEGER },
    tax: { type: DataTypes.INTEGER },
    total: { type: DataTypes.INTEGER },
    payment_method: { type: DataTypes.ENUM('card', 'sepa_debit', 'bank_transfer') },
    issued_on: { type: DataTypes.DATEONLY },
    due_on: { type: DataTypes.DATEONLY },
    paid_at: { type: DataTypes.DATE },
    // Size of the PDF, in bytes
    pdf_size: { type: DataTypes.INTEGER }
  }, options('invoices'));

  const Tickets = sequelize.define('tickets', {
    subject: { type: DataTypes.STRING },
    body: { type: DataTypes.TEXT },
    category: { type: DataTypes.ENUM('billing', 'bug', 'feature_request', 'account', 'integration') },
    priority: { type: DataTypes.ENUM('low', 'normal', 'high', 'urgent') },
    status: { type: DataTypes.ENUM('open', 'pending', 'solved') },
    channel: { type: DataTypes.ENUM('email', 'chat', 'phone') },
    // 1 to 5, once solved
    satisfaction: { type: DataTypes.INTEGER },
    tags: { type: DataTypes.JSON },
    created_at: { type: DataTypes.DATE },
    first_response_at: { type: DataTypes.DATE },
    solved_at: { type: DataTypes.DATE }
  }, options('tickets'));

  // Relations
  Companies.hasMany(Users, { foreignKey: 'company_id', as: 'users' });
  Companies.hasMany(Subscriptions, { foreignKey: 'company_id', as: 'subscriptions' });
  Companies.hasMany(Invoices, { foreignKey: 'company_id', as: 'invoices' });
  Companies.hasMany(Tickets, { foreignKey: 'company_id', as: 'tickets' });

  Users.belongsTo(Companies, { foreignKey: 'company_id', as: 'company' });
  Users.hasMany(Tickets, { foreignKey: 'user_id', as: 'tickets' });

  Subscriptions.belongsTo(Companies, { foreignKey: 'company_id', as: 'company' });
  Subscriptions.hasMany(Invoices, { foreignKey: 'subscription_id', as: 'invoices' });

  Invoices.belongsTo(Companies, { foreignKey: 'company_id', as: 'company' });
  Invoices.belongsTo(Subscriptions, { foreignKey: 'subscription_id', as: 'subscription' });

  Tickets.belongsTo(Companies, { foreignKey: 'company_id', as: 'company' });
  Tickets.belongsTo(Users, { foreignKey: 'user_id', as: 'requester' });

  const db = {
    companies: Companies,
    users: Users,
    subscriptions: Subscriptions,
    invoices: Invoices,
    tickets: Tickets
  };

  // Parents first: the order to fill the tables
  const TABLES = ['companies', 'users', 'subscriptions', 'invoices', 'tickets'];

  return { sequelize, Sequelize, db, TABLES, DB_PATH: dbPath };
};

module.exports = { ...createDatabase(DB_PATH), createDatabase };
