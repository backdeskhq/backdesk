# Backdesk

A self-hosted admin panel: an npm package mounted in the host Express app
(`app.use('/admin', backdesk({ models, users }))`), served as a fetch handler (`backdesk.web`, for Next.js or Hono)
or run on its own (`npx backdesk start`), that ships the UI, the API and an MCP server for AI agents. The data come from the Mongoose or Sequelize models of the host, or straight
from its SQL database (`database: url`) when it has none (Prisma, Drizzle, another language).
**The whole configuration lives in the host's code**; the `_backdesk` table of its database only keeps activity
(feed, sessions, agent keys and logs, profiles). The Pro features are unlocked by a license key verified offline
(Ed25519).

**The technical contract is `docs/ARCHITECTURE.md`** (public API, storage, auth, license, every endpoint). Read it
before touching the server or the UI.

## Layout

| Folder | What |
| --- | --- |
| `packages/backdesk/` | The published npm package (CommonJS): server, Mongoose and Sequelize connectors, compiled UI in `ui/` (ignored by git) |
| `packages/ui/` | Source of the UI (React 18, Vite, Tailwind 3), compiled into `packages/backdesk/ui` |
| `examples/sqlite/` | Demo with Express, Sequelize and SQLite, sample data "Orvana", settings and dashboards in `display.js` |
| `examples/sqlite/public.js` | The public demo (demo.backdesk.dev, `Dockerfile` next to it): no login (`auth` option), one sandbox per visitor (a copy of a template database, its own panel at `/s/<id>/admin`, deleted after an hour), a history written at boot through the real API and MCP server, `public-bar.js` injected over the panel. A sandbox is opened by the script of a waiting page (`POST /open`), never by a plain `GET /`: scanners found the host within minutes and opened one per request. Free agent queries (`can_query`) are refused there: SQLite has no query timeout |
| `examples/mongoose/` | Demo with Express and Mongoose (mongodb-memory-server) |
| `examples/standalone/` | Demo without models nor host app: `backdesk start` on the database of the SQLite demo |
| `.github/workflows/ci.yml` | Lint and build of the UI, tests of the package on Node 18 / 20 / 22 |

The website, the documentation and the license tooling live in another, private repository.

## Commands

```
npm install
npm run build:ui                         # needed after a clone or a change in the UI
npm test                                 # server tests (jest)
node examples/sqlite/server.js           # http://localhost:3050/admin, prints the demo accounts
node examples/mongoose/server.js         # http://localhost:3051/admin
npm start --workspace examples/standalone  # http://localhost:3052, no model: the tables are read from the database
npx backdesk hash                        # scrypt hash of a password, for `users[].password`
npm run dev --workspace packages/ui      # UI with hot reload (see packages/ui/DEV.md)
```

The tests of the Pro features need the private key of the licenses, which is not here: they are skipped without
it. With the key: `BACKDESK_LICENSE_PRIVATE_KEY_FILE=/path/to/license-private.pem npm test`.
On a real database: `BACKDESK_TEST_DB=postgres://… npx jest test/connectors test/store.test.js test/direct.test.js`
(or `mysql://…`). The CI does not: run it by hand after touching a connector or `src/direct/`.

## Rules

- Always braces for `if` / `else if` / `else`, even around a single `return`.
- The server never does `require('mongoose')` nor `require('sequelize')`: it goes through the models it receives
  (`model.base` / `model.db`, `model.sequelize`). Two copies of an ORM do not share their connections.
  One exception: `src/direct/` (the `database` option), where there is no model of the host to go through.
- A new or changed option goes in `packages/backdesk/index.d.ts` too: the types are written by hand.
- The name of the product lives in `packages/backdesk/src/brand.js` and `packages/ui/src/brand/`.
- Tests: for critical bugs and key flows only, not one per change.
- Deprecated React API: migrate, do not silence.

## Everything in code

Nothing that describes the panel is set in the UI or stored in the database, so dev, staging and production show
the same thing. There is no editor in the UI.

| Option | What |
| --- | --- |
| `users`, `roles`, `auth`, `sso` | Who signs in and with which rights |
| `name`, `logo` | Name and logo of the panel |
| `modelSettings` | Per model: names, reference fields, columns, field display and `access` (`write`, `read`, `reveal`, `masked`, `hidden`), action buttons, `overview` |
| `dashboards` | The dashboards. A chart is a `query` function of the host, its result checked by type |
| `models` | Models, actions, segments |
| `database` | Instead of `models`: a connection URL, the tables are read at boot. Actions and segments in `tableOptions` |

Code: `packages/backdesk/src/app/declared.js` and `src/app/blocks.js` (read and validate, never throw: a
configuration error is reported in the console and ignored) and `src/auth/config.js` (which does throw at boot).

## Access

Two exclusive modes, validated at boot by `packages/backdesk/src/auth/config.js`:

- **Static**: `users: [{ email, role, password?, emailCode? }]`. `password` in plain text (an environment
  variable) or a `scrypt$…` hash. `emailCode` is per user, `false` by default, alone or on top of the password.
- **Custom**: `auth: async req => ({ email, role })`, called on every request. Without an `email` or a known
  `role`, access is refused.

Roles: `admin`, `member`, or a key of the `roles` option (Pro).
