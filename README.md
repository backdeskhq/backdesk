# Backdesk

[![npm](https://img.shields.io/npm/v/backdesk)](https://www.npmjs.com/package/backdesk)
[![CI](https://github.com/backdeskhq/backdesk/actions/workflows/ci.yml/badge.svg)](https://github.com/backdeskhq/backdesk/actions/workflows/ci.yml)
[![Node](https://img.shields.io/node/v/backdesk)](https://www.npmjs.com/package/backdesk)

A self-hosted admin panel for Express, configured in code, with an MCP server for AI agents.

[Website](https://backdesk.dev) · [Documentation](https://backdesk.dev/docs) · [npm](https://www.npmjs.com/package/backdesk)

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

![The invoices of the demo, with their segments, search and filters](docs/screenshots/data.png)

This repository holds the package, its UI and the demos.

| Folder | What |
| --- | --- |
| [`packages/backdesk/`](packages/backdesk/) | The npm package: server, Mongoose and Sequelize connectors, MCP server. Its [README](packages/backdesk/README.md) is the user documentation. |
| [`packages/ui/`](packages/ui/) | The React UI, compiled into `packages/backdesk/ui`. See [DEV.md](packages/ui/DEV.md). |
| [`examples/sqlite/`](examples/sqlite/) | Demo with Sequelize and SQLite, sample data included. |
| [`examples/mongoose/`](examples/mongoose/) | Demo with Mongoose, on an in-memory MongoDB. |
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
