# Backdesk

[![npm](https://img.shields.io/npm/v/backdesk)](https://www.npmjs.com/package/backdesk)
[![CI](https://github.com/backdeskhq/backdesk/actions/workflows/ci.yml/badge.svg)](https://github.com/backdeskhq/backdesk/actions/workflows/ci.yml)
[![Node](https://img.shields.io/node/v/backdesk)](https://www.npmjs.com/package/backdesk)

Backdesk is an admin panel for your backend, installed as an npm package and configured in
code. Give it your Mongoose or Sequelize models, or just the URL of your SQL database, whatever
wrote its tables (Prisma, Drizzle, TypeORM, another language). It does two things:

- **An admin panel for your team.** One line serves lists, record pages, forms, dashboards,
  sign-in, roles and an audit trail, built from your models or from your tables, in ten
  languages.
- **An MCP server for your AI agents.** Agents read the same data with keys limited to the
  models you pick and write their own read-only queries. They can only change something by
  proposing one of your actions, which a person approves. Every call is logged.

It is self-hosted: the UI, the API, the users and the MCP server all live in your app, and
everything Backdesk stores goes into **your own database** (MongoDB, PostgreSQL, MySQL,
MariaDB, SQLite). No account, no project id, no secret to copy, no call to any external
service. Free for any number of users; custom roles, AI agents, single sign-on and the IP
allow-list are in Pro, a one-time purchase.

[Live demo](https://demo.backdesk.dev) · [Website](https://backdesk.dev) · [Documentation](https://backdesk.dev/docs/) · [Pricing](https://backdesk.dev/pricing/) · [npm](https://www.npmjs.com/package/backdesk) · [llms.txt](https://backdesk.dev/llms.txt)

![A dashboard of the demo: revenue, paying customers, invoices paid per month](docs/screenshots/dashboard.png)

```sh
npm install backdesk
```

```js
const backdesk = require('backdesk');

app.use('/admin', backdesk({
  models: [Customer, Invoice],
  users: [{ email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }]
}));
```

Without models, from the database itself (`npm install backdesk sequelize pg`):

```js
app.use('/admin', backdesk({
  database: process.env.DATABASE_URL,
  users: [{ email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }]
}));
```

In Next.js, Hono or another framework, `backdesk.web(options)` is the same panel as a `Request → Response` handler. Without any app, the options go in a `backdesk.config.js` file and `npx backdesk start` serves the panel.

![The invoices of the demo, with their segments, search and filters](docs/screenshots/data.png)

## Is it for you?

Backdesk fits a team that wants a standard admin panel and agent access without building
them, on one of these:

- an Express app with Mongoose (MongoDB) or Sequelize models: the panel is mounted in the app
  and writes through your models, with their validations and hooks;
- any app on PostgreSQL, MySQL, MariaDB or SQLite, whatever its ORM (Prisma, Drizzle, TypeORM,
  Kysely, plain SQL), its framework or its language: the panel reads the tables from the
  database, mounted in an Express app, served from Next.js or Hono with `backdesk.web`, or run
  on its own with `npx backdesk start`.

It does not fit MongoDB without Mongoose, or a team that wants to design its own screens: you
choose what the UI shows (columns, fields, actions, dashboards), not how it is built.

Step by step: [Express and Mongoose](https://backdesk.dev/use-cases/express-mongoose-admin-panel/),
[Express and Sequelize](https://backdesk.dev/use-cases/express-sequelize-admin-panel/),
[an MCP server for your database](https://backdesk.dev/use-cases/mcp-server-for-your-database/).

Compared to other tools: [AdminJS](https://backdesk.dev/compare/adminjs/),
[Forest Admin](https://backdesk.dev/compare/forest-admin/),
[Retool](https://backdesk.dev/compare/retool/),
[Adminmate](https://backdesk.dev/compare/adminmate/).

## This repository

This repository holds the package, its UI and the demos.

| Folder | What |
| --- | --- |
| [`packages/backdesk/`](packages/backdesk/) | The npm package: server, Mongoose and Sequelize connectors, MCP server. Its [README](packages/backdesk/README.md) is the user documentation. |
| [`packages/ui/`](packages/ui/) | The React UI, compiled into `packages/backdesk/ui`. See [DEV.md](packages/ui/DEV.md). |
| [`examples/sqlite/`](examples/sqlite/) | Demo with Sequelize and SQLite, sample data included. `public.js` is the same demo as it runs on [demo.backdesk.dev](https://demo.backdesk.dev): no account, one private copy of the data per visitor. |
| [`examples/mongoose/`](examples/mongoose/) | Demo with Mongoose, on an in-memory MongoDB. |
| [`examples/standalone/`](examples/standalone/) | Demo without models nor host app: `npx backdesk start` on the database of the SQLite demo. |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | The technical contract: options, storage, auth, API, MCP. |

## Run it

```sh
npm install
npm run build:ui                  # the package serves the compiled UI
node examples/sqlite/server.js    # http://localhost:3050/admin, the accounts are printed in the console
```

## Work on it

```sh
npm test                                    # server tests
npm run dev --workspace packages/ui         # UI with hot reload, in front of the SQLite demo
```

Node 18 or later runs the package. Building the UI needs Node 20.19 or later.

The tests of the Pro features (custom roles, AI agents, single sign-on, IP restriction) sign license keys with the private key of the vendor, which is not in this repository: without it they are skipped.

## License

Backdesk is source-available, not open source. See [LICENSE.md](LICENSE.md).

To report a vulnerability, see [SECURITY.md](SECURITY.md). To report a bug or propose a change, see [CONTRIBUTING.md](CONTRIBUTING.md).
