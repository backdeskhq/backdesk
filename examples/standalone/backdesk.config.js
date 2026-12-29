// Backdesk demo without a host app: `npx backdesk start` reads this file and serves the panel on its own.
// The tables are read from the database, so there is no model here: this is what an app written with Prisma,
// Drizzle or another language than JavaScript passes.
//
// The database is the one of the SQLite demo (Orvana, a fictional SaaS), created when it is missing.
const sqliteDemo = require('../sqlite/models');
const { prepareDatabase } = require('../sqlite/seed');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'orvana-demo';

module.exports = async () => {
  await prepareDatabase(sqliteDemo);
  console.log(`Sign in with admin@orvana.test, password "${DEMO_PASSWORD}"`);

  return {
    name: 'Orvana',
    // In a real app: process.env.DATABASE_URL ("postgres://user:password@host/db", "mysql://…")
    database: `sqlite:${sqliteDemo.DB_PATH}`,
    users: [
      { email: 'admin@orvana.test', role: 'admin', password: DEMO_PASSWORD, firstname: 'Ada', lastname: 'Admin' }
    ],
    port: 3052
  };
};
