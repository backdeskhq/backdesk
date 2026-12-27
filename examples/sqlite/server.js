// Backdesk demo: an Express app with Sequelize and SQLite. No setup: `node server.js`, then sign in with one of the
// accounts printed in the console. The data (Orvana, a fictional SaaS) are created in demo.sqlite when
// the file is missing: delete it to start again from scratch (DEMO_DB=/path/to/file.sqlite uses another file).
const path = require('path');
const express = require('express');
const backdesk = require('backdesk');

const database = require('./models');
const { prepareDatabase } = require('./seed');
const getAdminModels = require('./admin');
const getDisplay = require('./display');

const PORT = parseInt(process.env.PORT, 10) || 3050;

// Who can sign in. In a real app the passwords come from environment variables (or are hashes made with
// `npx backdesk hash`), and this list is the same in dev, staging and production.
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'orvana-demo';
const users = [
  { email: 'admin@orvana.test', role: 'admin', password: DEMO_PASSWORD, firstname: 'Ada', lastname: 'Admin' },
  { email: 'member@orvana.test', role: 'member', password: DEMO_PASSWORD, firstname: 'Max', lastname: 'Member' },
  // No password: signs in with a code sent by email (here the "email" is printed in the console)
  { email: 'code@orvana.test', role: 'member', emailCode: true, firstname: 'Cody', lastname: 'Code' }
];

const mailer = async message => {
  console.log(`[demo mailer] To: ${message.to} | ${message.subject}`);
};

const start = async () => {
  const result = await prepareDatabase(database);
  if (result.seeded) {
    const summary = Object.entries(result.counts).map(([table, count]) => `${count} ${table}`).join(', ');
    console.log(`Demo data created in ${path.basename(database.DB_PATH)}: ${summary}`);
  }
  else if (result.shiftedDays > 0) {
    console.log(`Demo data moved forward by ${result.shiftedDays} day(s): they end today`);
  }

  const app = express();
  const display = getDisplay(database);

  // The whole admin panel: UI, API, users and MCP server, stored in the same database (table _backdesk)
  app.use('/admin', backdesk({
    name: 'Orvana',
    models: getAdminModels(database.db),
    users,
    mailer,
    // Names, columns, field formats and dashboards: declared in the code, the same in every environment
    modelSettings: display.modelSettings,
    dashboards: display.dashboards
  }));

  app.get('/', (req, res) => {
    res.redirect('/admin');
  });

  app.listen(PORT, () => {
    console.log(`Orvana demo app listening on http://localhost:${PORT} (admin panel: http://localhost:${PORT}/admin)`);
    console.log(`Sign in with admin@orvana.test or member@orvana.test, password "${DEMO_PASSWORD}", or with code@orvana.test and the code printed here`);
  });
};

start().catch(err => {
  console.error(err);
  process.exit(1);
});
