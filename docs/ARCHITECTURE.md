# Backdesk — architecture & contract

Backdesk is the self-hosted successor of Adminmate: one npm package, mounted in the
host Express app (or run on its own with `npx backdesk start`), that ships the admin UI, its
API, user management, an MCP server for AI agents, and stores all of its own state in the host
database. The data come from the Mongoose or Sequelize models of the host, or straight from
its SQL database (`database` option) when it has none.

The name lives in one place per package (`packages/backdesk/src/brand.js`, `packages/ui/src/brand/`).

## Repo layout

```
packages/backdesk/      the npm package "backdesk" (CommonJS, Node >= 18)
  index.js              public entry: module.exports = backdesk(options) -> express.Router
  index.d.ts            TypeScript types of the public API, written by hand: update them with the options
  src/brand.js          name, cookie name, table name, header prefix
  src/store/            `_backdesk` storage: index.js (interface) + mongoose.js + sequelize.js + memory.js (tests)
  src/auth/             config (`users`, `roles`, `auth`), sessions, passwords (scrypt), login codes, brute force
  src/app/              app API: bootstrap, users, roles, declared model settings and dashboards, grid, feed, agents, license
  src/data/             data API (ex adminmate-express-core): router, perms, actions, export
  src/mcp/              MCP server (ex core/src/mcp), agent keys verified locally
  src/connectors/mongoose/   data connector (ex adminmate-express-mongoose/src)
  src/connectors/sequelize/  data connector (ex adminmate-express-sequelize/src)
  src/direct/           `database` option: reads the tables and defines Sequelize models for the connector above
  src/standalone.js     `npx backdesk start`: an Express server around the router, from backdesk.config.js
  src/web.js            `backdesk.web(options)`: the router as a fetch handler, (Request) => Response
  src/license/          offline Ed25519 license verification
  ui/                   built UI (output of packages/ui, gitignored, shipped in the npm tarball)
  test/
packages/ui/            React 18 + Vite app (ex adminmate-app), builds into ../backdesk/ui
examples/sqlite/        Express + Sequelize + SQLite demo (Orvana seed), zero setup
examples/mongoose/      Express + Mongoose demo (mongodb-memory-server)
examples/standalone/    `npx backdesk start` on the database of the SQLite demo: no model, no host app
```

## Public API (the plug-and-play promise)

```js
const express = require('express');
const backdesk = require('backdesk');
const { User, Order } = require('./models'); // Mongoose or Sequelize models

const app = express();
app.use('/admin', backdesk({
  models: [User, Order],
  users: [{ email: 'you@company.com', role: 'admin', password: process.env.ADMIN_PASSWORD }]
}));
app.listen(3000);
```

That is the whole install. No account to create, no project id, no secret to copy: who may
sign in is configuration, the same in dev, staging and production. Without `users` nor `auth`
the UI shows the snippet to add and nobody can come in.

Options (all optional except one of `models` or `database`):

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `models` | array | — | ORM models, or `{ model, slug, actions, segments, options: { canCreate, canUpdate, canDelete } }` (legacy Adminmate shape). `slug` defaults to a slugified model name. Mongoose vs Sequelize is auto-detected from the first model. |
| `database` | string or `{ url, tables?, exclude?, tableOptions?, options? }` | — | instead of `models`: a connection URL, the tables are read at boot (see "Direct connection"). Exclusive with `models` |
| `name` | string | `'Admin'` | name of the admin panel. Only set here |
| `logo` | string | none | logo: an `https://` URL or a `data:image/…` URL of 100 KB at most. Only set here |
| `locale` | one of `LOCALES` (`src/locales.js`) | none | language of the interface for the users who chose none (see "Languages") |
| `modelSettings` | `{ <slug>: settings }` | none | names, columns, field formats and overview page of the models |
| `dashboards` | `[{ name, slug?, blocks }]` | none | the dashboards |
| `license` | string | `process.env.BACKDESK_LICENSE` | license key; can also be pasted in the UI |
| `users` | `[{ email, role, password?, emailCode?, firstname?, lastname? }]` | none | static users (see "Auth & users"). Exclusive with `auth` |
| `roles` | `{ <key>: { name?, sections?, models, dashboards? } }` | `{}` | custom roles (Pro), referenced by key from `users[].role` or from what `auth` returns |
| `sso` | `{ google, microsoft, okta, github, oidc }` | none | Pro, static mode only: single sign-on providers (`src/auth/sso.js`) |
| `auth` | `async (req) => ({ email, role, firstname?, lastname? }) \| null` | none | custom login: the host app says who the visitor is and what they may do. Exclusive with `users` |
| `loginUrl`, `logoutUrl` | string | none | with `auth` only: a path or an https URL, `{url}` = the page to come back to. Returned by the status as `login_url` / `logout_url` |
| `mailer` | `async ({ type: 'login_code', to, subject, text, html, code }) => {}` | none | sends the sign-in codes of the users with `emailCode: true` |
| `secret` | string | generated, stored in `_backdesk` | HMAC key of the login codes and of the credentials fingerprint of the sessions |
| `publicUrl` | string | derived from the request | absolute URL of the mount point, for links in emails |
| `authorizedIps` | string[] | none | Pro. Exact addresses or IPv4 ranges (`a.b.c.d/n`); `::ffff:a.b.c.d` is read as `a.b.c.d` |
| `store` | object | auto | custom store adapter (tests use the memory store) |

The mount path is never configured: it is read from `req.baseUrl` at runtime.
The router must work whatever the Express version of the host (4 or 5) and must NEVER
`require('mongoose')` or `require('sequelize')` itself: always reach the ORM through the
models that were passed in (`model.base` / `model.db` for Mongoose, `model.sequelize` and
`model.sequelize.constructor` (`Sequelize`, `Op`) for Sequelize). Two copies of an ORM in one
process do not share connections. Both are optional peer dependencies.

The one exception is `src/direct/`, which does `require('sequelize')`: with the `database`
option there is no model of the host, hence no copy to share a connection with.

### Direct connection (`database` option, `src/direct/index.js`)

`backdesk({ database })` returns its router at once. `open()` is synchronous (a wrong option
or a missing driver throws at boot); `introspect()` then reads the tables and the panel is
built over the models it defines, exactly as if the host had passed them (`build()` in
`index.js`). Until then the requests wait; if it failed they get `503 { code: 'not_ready' }`.
A database that was unreachable is tried again when a request comes, at most every 5 seconds;
a configuration error is not. `router.backdesk.close()` closes the connection.

- Tables: `queryInterface.showAllTables()`, minus `TOOL_TABLES` (migration tables, `_backdesk`)
  and `exclude`, or exactly `tables`. A table without a primary key is left out and named in
  the boot log. Default schema only.
- Columns: `describeTable()`; the reported type is mapped to a Sequelize data type by
  `readType()`. The attribute is named after the column. Binary columns are left out. On
  PostgreSQL and SQLite, `TEXT` is a `STRING` (one line), since it is the everyday string
  there. PostgreSQL arrays get their element type from `information_schema.columns.udt_name`.
- Required: `allowNull` is true when the column has a default in the database, so the form
  does not ask for a value the database fills.
- Keys: a lone integer primary key is `autoIncrement` (MySQL: when the column says so). A lone
  text or UUID primary key without a default gets a `defaultValue` function (random UUID, or
  random hex cut to the length of the column): what Prisma's client computes for
  `@default(cuid())` / `@default(uuid())`.
- Dates: a date column named `createdAt` / `created_at`, `updatedAt` / `updated_at` turns the
  `timestamps` of the model on, so Sequelize writes them and the connector reports them as
  managed (read-only). No `paranoid`: a `deleted_at` column is a plain column.
- References: a foreign key of one column that points to the lone primary key of another
  table of the panel becomes a `belongsTo` (alias `__<column>`, `constraints: false`), which
  is where the Sequelize connector reads the references.
- PostgreSQL `timestamp without time zone` (OID 1114): parsed as UTC, by a parser set on the
  connection manager of this Sequelize instance only, never on the `pg` module.
- `tableOptions[table]` is spread into the entry of `models`: `{ slug, actions, segments, options }`.

### Fetch handler (`backdesk.web(options)`, `src/web.js`)

For the hosts that are not Express (Next.js route handlers, Hono, Bun…). Same options, plus
`basePath` (the mount path cannot be read from a `Request`) and `trustProxy`. The panel stays
the Express router, mounted in an Express app that never listens: each `Request` becomes an
`http.IncomingMessage` (fake socket, body already read, 2 MB at most) and an
`http.ServerResponse` whose `write` / `end` keep the bytes, returned as a `Response`. Responses
are buffered, not streamed.

The router is built at the first request (or at the first read of `handler.backdesk`), not at
the call: Next.js loads the route files during `next build`, without the database. A wrong
option therefore throws at each request instead of at boot.

`app.set('backdesk host', true)` marks the Express apps Backdesk creates itself (here and in
the standalone server), so that the proxy warning names the `trustProxy` option.

### Standalone (`npx backdesk start`, `src/standalone.js`)

Loads `backdesk.config.js` / `.cjs` / `.mjs` from the working directory (or `--config`), an
object or a function that returns one; the keys `port`, `host` and `trustProxy` set the
server, the rest are the options of `backdesk()`. Without a file: `DATABASE_URL`,
`BACKDESK_ADMIN_EMAIL`, `BACKDESK_ADMIN_PASSWORD`. The router is mounted at the root. The
process exits with an error when the panel could not start.

## URLs (relative to the mount path, e.g. `/admin`)

```
/                     UI (index.html, SPA fallback for any non-API, non-asset path)
/assets/*             UI static files
/api/*                JSON API
/mcp                  MCP endpoint (streamable HTTP), agent key in `Authorization: Bearer`
```

UI build: Vite `base: './'`. The server reads `ui/index.html` once, and per request
rewrites `./assets/` to `<mount>/assets/` and injects
`<script>window.__BACKDESK__ = { base: "/admin", api: "/admin/api" }</script>`
(JSON-escaped). The UI uses `BrowserRouter basename={base}`.

## Storage: one table, `_backdesk`

Everything Backdesk owns lives in a single collection (Mongo) / table (SQL) of the host
database, so there is no schema migration to maintain per engine:

| column | type | notes |
| --- | --- | --- |
| `id` | string(32), PK | random hex |
| `type` | string(40), indexed | `user`, `session`, `login_code`, `setting`, `feed`, `agent_key`, `agent_request`, `agent_claim`, `agent_log`, `bruteforce`… |
| `ref` | string(190), nullable, indexed with `type` | lookup key (user email, session token hash, model slug, dashboard slug…) |
| `data` | JSON (TEXT for SQL, object for Mongo) | the document |
| `created_at`, `updated_at` | date | indexed with `type` for pagination |

Store interface (async, same for every adapter):

```
init()                                  create the table / indexes if missing (idempotent)
get(type, id)                           -> doc | null
findOne(type, { ref })                  -> doc | null
find(type, { ref?, refIn?, limit?, offset?, order?: 'asc'|'desc', before?, after? })  -> doc[]
count(type, { ref? })                   -> number
insert(type, data, { ref?, id? })       -> doc
update(type, id, patch, { ref? })       -> doc   (shallow merge into data)
replace(type, id, data, { ref? })       -> doc
remove(type, id)                        -> boolean
removeWhere(type, { ref? })             -> number
```

A doc is returned flattened: `{ _id, ...data, created_date, updated_date }` (`_id` and the
`*_date` names are kept because the UI inherited them from Adminmate). Small types
(users, roles, dashboards, settings) are filtered in memory; only `feed`, `agent_log`,
`agent_request`, `session` need `ref` + date pagination.

## Auth & users

Who may sign in and with which role is configuration, never data: nothing to recreate per
environment. Two exclusive modes (`src/auth/config.js` validates them at boot and throws on a
structural mistake: both options, invalid email, duplicate, unknown role).

**Static (`users` option).** One entry per person:

| key | notes |
| --- | --- |
| `email` | required, unique, lowercased |
| `role` | required: `'admin'`, `'member'` or a key of `roles` |
| `password` | optional. Plain text (meant to come from an environment variable) or a `scrypt$N$r$p$salt$hash` string (`npx backdesk hash`, `backdesk.hashPassword()`), which can be committed |
| `emailCode` | optional, `false` by default. `true`: this user may sign in with a 6-digit code sent by the `mailer`. Alone or on top of a password |
| `firstname`, `lastname` | optional, win over what the user typed in their profile |

A user with no usable method (no password, or `emailCode` without a `mailer`) is reported with
a `console.warn` and cannot sign in; it is never fatal (a missing environment variable must
not take the host app down).

- Session: random 32-byte token in an `httpOnly`, `SameSite=Lax` cookie (`Secure` when the
  request is https), path = mount path; only its SHA-256 is stored (`session`, ref = hash),
  30 days sliding. The configuration is read at every request: the session dies as soon as
  the user leaves `users` or their `password` changes (fingerprint
  `HMAC(secret, email|password)` kept in the session), and a new role applies at once.
- Login code: 6 digits, 10 minutes, single use, 5 attempts, one at a time per email; only
  `HMAC(secret, email|code)` is stored (`login_code`, ref = hash of the email).
  `POST /auth/code` always answers `{}` and the email is sent without being awaited, so that
  neither the answer nor its timing tells whether an email may receive a code. Limits: 5
  requests per email + IP and 10 codes per email whatever the IP, per 15 minutes.
- Brute force (`auth.attempts`, type `bruteforce`): 5 failed logins (password or code) per email +
  IP per 15 minutes, and 20 per email whatever the IP, so that changing address does not give
  more tries. The same two counters guard the confirmation of an identity (`confirmIdentity`).
- Proxy: `req.ip` and `req.secure` come from the Express app of the host. Behind a proxy without
  `trust proxy` they are the ones of the proxy (shared login limit, `authorizedIps` on the wrong
  address, cookie without `Secure`). The router warns once in the console at the first request
  that carries `X-Forwarded-For` while the app does not trust its proxy.

**Single sign-on (`sso` option, Pro, static mode).** The provider proves an identity; the
`users` option still decides who comes in and with which role (a user then needs neither a
password nor `emailCode`). Providers: `google` (`hostedDomain?`), `microsoft` (`tenant`
required, never `common`), `okta` (`domain`), `oidc` (`issuer`, `name?`, `trustEmail?`) and
`github` (OAuth 2, verified emails read from its API). An incomplete provider is reported and
left out, never fatal.

- `GET /auth/sso/:provider/start?next=` stores `{ nonce, PKCE verifier, redirect_uri, next }`
  (type `sso_state`, ref = hash of the state, 10 minutes, single use), sets the state in an
  `httpOnly` cookie (the same browser must come back) and redirects to the provider.
- `GET /auth/sso/:provider/callback` checks the state against the cookie, exchanges the code
  (PKCE), verifies the ID token (RS/ES signature with the keys of the provider, `iss`, `aud`,
  `exp`, `nonce`; `email_verified` must be true unless the provider is single-tenant), finds
  the user of `users` by email, opens the session and redirects to `next` (a path of the app).
- Any failure redirects to `<mount>/login?sso_error=<code>` (`unknown_user`,
  `email_not_verified`, `invalid_state`, `invalid_token`, `access_denied`, `provider_error`,
  `license_required`, `not_configured`…). `status.sso` lists `[{ id, name }]` for the buttons,
  empty without the license.
- `redirect_uri` = `publicUrl` (else the URL of the request) + `/api/auth/sso/<id>/callback`.
- Only URLs in https are called (http is accepted for a provider on localhost: tests).

**Custom (`auth` option).** `auth(req)` is called at every request and returns
`{ email, role, firstname?, lastname? }` or `null`. Fail closed: no valid `email`, no `role`
or a role that is neither `admin`, `member` nor a key of `roles` = `401`, with one
`console.warn` per reason. There is no login form, no session cookie, no logout.

**Roles.** `admin` (everything, settings included), `member` (all the data, dashboards and
collaboration, no settings), or a key of the `roles` option:

```js
roles: {
  support: {
    name: 'Support',                              // default: the key
    sections: ['data', 'collaboration'],          // default: data, dashboard, collaboration (never settings)
    models: {
      '*': 'read',                                // level of the models that are not listed (default: no access)
      tickets: 'write',                           // 'read' | 'write' | true | false
      users: { create: false, update: ['name'], delete: false, actions: ['ban'], segments: true }
    },
    dashboards: { finance: false }                // per slug, `'*'` for the default; visible unless false
  }
}
```

`update`, `actions`, `segments` take `true` (all), `false` or a list; `segments` defaults to
all, the rest to nothing. `'read'` = see + every segment; `'write'` = everything. A role is normalized at boot into the legacy "team" shape the permissions were
already computed from (`authorized_sections`, `authorized_models`, `formatted_data[]`).
The legacy `owner` and `developer` roles and the environments are gone.

**Profile rows.** The `user` type only holds `{ email, firstname, lastname, thumbnail }`
(custom mode: also the last `role` and `last_seen_at`), because the feed, the dashboards and
the audit trail point to a user id. The id is derived from the email
(`sha256('user:' + email)`, 32 hex chars), so it is the same in every environment. Rows are
created on their own: at boot for every static user, at the first visit in custom mode.
A row is never deleted when its user loses access (the history keeps their name).

- CSRF: every non-GET `/api` request must carry `X-Requested-With: XMLHttpRequest`.
- Permissions are computed on the server at every request
  (`req.bd = { user, role, role_key, perms }`). The legacy JWT permission tokens
  (`AM-Admin-Token`, `AM-Admin-Perm-Token`, `AM-Admin-Model-Perm-Token`) are removed.

## License (one-time purchase, verified offline)

Key = `BD1.<base64url(JSON payload)>.<base64url(Ed25519 signature of the payload bytes)>`

Payload: `{ id, email, plan: 'pro', projects: 1 | 'unlimited', issued_at: 'YYYY-MM-DD' }`

Public key (embedded in `src/license/`), SPKI PEM:

```
-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA/tFWF9DG+50/XmlhMlRynt72WzI5hEIItHbMfBrCDlQ=
-----END PUBLIC KEY-----
```

No network call, ever. A key never expires and is valid for every version of the package.
Nothing is promised about how many versions will be released. An invalid key (`reason`:
`malformed`, `bad_signature`, `invalid_payload`) leaves the app on the free plan.

| | Free | Pro (one-time) |
| --- | --- | --- |
| Data CRUD, filters, segments, actions, CSV export | yes | yes |
| Dashboards & charts, collaboration feed | yes | yes |
| Users | unlimited | unlimited |
| Custom roles (`roles` option, per-model permissions) | no | yes |
| AI agents: MCP server, agent keys, human approvals, agent logs | no | yes |
| IP restriction (`authorizedIps`) | no | yes |
| Single sign-on (`sso`) | no | yes |

Gating is enforced on the server: a gated endpoint answers
`402 { code: 'license_required', feature: 'roles' | 'agents' | 'ip_restriction' | 'sso' }`. The number of users is never limited.

- `ip_restriction`: with `authorizedIps` and no license, EVERY `/api` and `/mcp` request
  answers the `402` (fail closed: ignoring the option would open an admin its developer
  believes restricted), and the console says so at boot. The license must then come from the
  `license` option or the environment.

- `roles`: a user whose role is a key of `roles` gets the `402` without the license. Nothing
  falls back to a wider access.

## API contract

Conventions: JSON; errors are `{ message, code? }`; `401 { code: 'not_authenticated' }`
when there is no valid session, `403 { code: 'not_authorized' }` when the role does not
allow it, `402` for a license gate. Unless listed below as changed, the request and
response bodies of an endpoint ported from Adminmate keep the exact legacy shape of its
controller (source of truth: `adminmate-api/server/controllers/*` and
`adminmate-express-core`), minus everything about projects, environments and billing.

### Auth (no session required)

```
GET  /api/auth/status                 -> { configured, authenticated, external_auth,
                                           methods: { password, email_code }, sso: [{ id, name }], license_required: 'roles'|null,
                                           app: { name, thumbnail } }
POST /api/auth/login                  { email, password } | { email, code } -> { user }                    (sets the cookie)
POST /api/auth/code                   { email } -> {}            (always 200; emails a code only to a user with `emailCode`)
POST /api/auth/logout                 -> {}
```

`user` = `{ _id, email, firstname, lastname, thumbnail }`. `configured` is false without `users`
nor `auth`; `external_auth` is true with `auth`. `methods` says which sign-in forms exist at
all, never per email. `login` and `code` answer `400 external_auth` in custom mode and
`400 not_configured` when nothing is configured.

### App (session required)

```
GET  /api/app/bootstrap -> {
  user,
  app: { name, thumbnail, database: 'mongodb'|'postgresql'|'mysql'|'sqlite'|…, package: { name, version } },
  role: 'admin'|'member', role_name: string|null,   (a custom role is a `member` with a `role_name`)
  confirm_with: 'password'|'code'|null,             (how an admin confirms who they are before a masked value is revealed)
  perm_ui: { visible_sections, visible_models, visible_settings_sections },
  models: [ …legacy `ui_config` model objects, with `perm_ui`, without `perm_token` ],
  features: { agents: bool, mcp: bool, agent_store: bool },
  license: { plan: 'free'|'pro', valid, reason?, email?, projects?, features: { roles, agents, ip_restriction, sso } }
}
```

`bootstrap` replaces the legacy trio `GET /api/current_user` + `GET /api/projects/:id`
+ `POST /api/projects/:id/ui_config` and the core `GET /config`.
`visible_sections` ⊂ `['data','dashboard','collaboration','settings']`;
`visible_settings_sections` is `['*']` for admins, `[]` for members.

```
PUT      /api/app/account                        { firstname, lastname, thumbnail }      (the profile; email and credentials are configuration)

GET      /api/app/users                          -> { users: [User], count, managed_by: 'config'|'auth' }
                                                 any (members get _id, names, thumbnail, is_active only, for @mentions)
GET      /api/app/roles                          -> { roles: [Role], licensed: bool }    admin

User = { _id, email, firstname, lastname, thumbnail, role: 'admin'|'member', role_key, role_name,
         methods: { password, email_code } | null, is_active, last_seen_at }
Role = { _id, key, name, sections, models: [{ slug, can_create, can_update, can_delete,
         can_use_actions, can_use_segments }], dashboard_default: 'read'|'none', dashboards: { <slug>: 'read'|'none' },
         members: [{ _id, email, firstname, lastname, thumbnail }] }
```

Users and roles are read-only: there is no endpoint to invite, edit, disable or delete a user,
nor to create or edit a role. `is_active` is false for a static user with no way to sign in.

```
GET      /api/app/dashboards                     -> { dashboards: [{ _id, name, slug, order }] }
GET      /api/app/dashboards/:id_or_slug         -> { dashboard: { _id, name, slug } }
GET      /api/app/grid/dashboard/:id_or_slug     -> { blocks }
GET      /api/app/grid/model_overview/:model     -> { blocks }
POST     /api/app/blocks/:id/query               { timeframe?, record_id? } -> { chart }
```

How the admin panel looks is read-only: it only comes from the options (`name`, `logo`,
`modelSettings`, `dashboards`). There is no endpoint to write a dashboard, a grid, the settings
of a model or of the app, and nothing of it is stored.

```
GET/POST     /api/app/feed                                    legacy (no env)
GET          /api/app/feed_updates                            legacy
POST         /api/app/mark_activity_as_read                   legacy
PUT/DELETE   /api/app/feed/:activity_id                       legacy

GET      /api/app/license                        -> license (same object as in bootstrap)
PUT      /api/app/license                        { key } -> license                      admin; 400 { code: 'invalid_license', reason }
DELETE   /api/app/license                        -> license

GET      /api/app/agents                         -> { agents: [AgentKey], mcp_url }      admin, Pro (`agents`)
POST     /api/app/agents                         { agent: { name, models: ['*'] | [slug], can_write: bool, can_query: bool, expires_in_days: number|null } }
                                                 -> { agent, token }   (the token is returned once, only its hash is stored)
DELETE   /api/app/agents/:id                     revoke
AgentKey = { _id, name, models, can_write, can_query, expires_at, last_used_at, created_by: { firstname, lastname }, created_date }
```

Images (avatars, app logo): the legacy `POST /api/upload` is gone. The UI resizes the image
in the browser (max 256×256, JPEG/WebP, under 64 KB) and sends it as a `data:` URL in
`thumbnail`. The server rejects a `thumbnail` that is not `data:image/…` or `https://…`, or over 100 KB.

### Data (session required, permissions from the session)

Same paths and bodies as `adminmate-express-core` (branch `feat/agents-mcp`), under `/api`:

```
GET    /api/models/:model                 GET  /api/models/:model/autocomplete     GET /api/models/:model/refs
POST   /api/models/:model/create          GET/PUT /api/models/:model/:id           DELETE /api/models/:model
GET    /api/models/:model/actions         POST /api/models/:model/actions/:ca
POST   /api/models/:model/export_csv      (`POST /api/query` and `POST /api/charts/:chart_code` are gone)
POST   /api/models/:model/:id/reveal      { field, password | code } -> { value }   (new: fields at the `reveal` level, admins)
GET    /api/agent_requests                GET  /api/agent_logs
POST   /api/models/:model/agent_requests/:id/approve | reject   (409 `already_decided`: the decision of a request is taken once, by
                                                                 inserting an `agent_claim` row whose id derives from the request, so two
                                                                 approvals arriving together run the action once)
```

The `AM-Model-Fields`, `AM-Ref-Fields`, `AM-Inline-Actions` request headers are kept as is.
`POST /login` and `GET /config` of the core are removed.

Audit trail: the server itself writes a `feed` entry after each successful create, update,
delete and action (legacy feed item shape), instead of trusting the browser to post it.

### MCP

`POST|GET|DELETE <mount>/mcp`, `Authorization: Bearer <agent key>`. Same tools and approval
flow as the core's `src/mcp`. An agent key is an opaque random token (`bd_agent_…`), looked up
by hash in the store on each request (revocation is immediate, no call to any external API).
Approval requests and agent logs live in the store (`agent_request`, `agent_log`).
Without a Pro license the endpoint answers 402.

## Languages

The interface exists in the ten most spoken languages: English (`en`), Chinese (`zh`, simplified),
Hindi (`hi`), Spanish (`es`), French (`fr`), Arabic (`ar`), Bengali (`bn`), Portuguese (`pt`,
Brazilian), Russian (`ru`) and Urdu (`ur`). Only the interface is translated: the names of the
models, fields, actions, segments and dashboards are shown as the host wrote them. Arabic and Urdu
set `dir="rtl"` on the page. Numbers and dates always use Latin digits.

- **Which language**: the one the user chose in their account (`locale` of their profile row,
  `PUT /api/app/account { locale: <code> | null }`), else the `locale` option, else the
  language of the browser, else English. `GET /api/auth/status` gives `locale` (the option, for the
  sign-in page) and the bootstrap `locale: { user, default }`. The UI decides
  (`pickLanguage` in `packages/ui/src/i18n/index.js`) and reloads when the account changes it.
- **Texts of the UI** (`packages/ui/src/i18n`): the English text is the key. `t("Save")`,
  `t("Delete {name}", { name })`, `tn(one, other, count)` for plurals, `tx(text, { el: <b/> })`
  with React elements, `msg("…")` for a text written at the top level of a module and translated
  later with `t(value)`. Each language has its dictionary in `src/i18n/<code>/` (one file per
  area, `common.js` for a text several areas use), loaded on demand with the dates of dayjs and
  the calendar of that language: only the language in use is downloaded. A plural entry is
  `[one, other]`, or its forms by plural category (`{ one, few, many, other }` in Russian, six in
  Arabic, `{ other }` in Chinese). A text without translation stays in English. Numbers go
  through `formatNumber`.
- **Messages of the server** stay in English in the API. The UI translates the ones it knows
  (`src/i18n/<code>/server.js`, looked up by `utils.getErrorMessage`); a message with a field name or
  a database error stays as it is. Console output, configuration warnings and the MCP tools are
  for developers and agents: English only.
- **Emails** (`src/locales.js`): the sign-in code is written in the language of the account, else
  the `locale` option, else English. The `mailer` receives `locale`.
- **Guard**: `npm run i18n --workspace packages/ui` (`scripts/check-i18n.cjs`), also run by
  `test/locale.test.js`: in every language, every text has its translation with the same
  placeholders, plural texts have the forms the language needs, the first argument of `t` / `tn` /
  `tx` / `msg` is a plain string, and no translation is left for a text that is gone.
- **Adding a text**: write it in English in the code, then its translation in every folder (the
  check lists the ones that miss).
- **Adding a language**: one more folder beside `fr/`, its entry in `LANGUAGES` (UI) and its code
  in `LOCALES` (`src/locales.js`), its emails in `MAILS`.

## Code style (owner's rule, applies to ported code too)

Always braces for `if` / `else if` / `else`, even for a single `return` or `throw`.
Never `if (cond) return x;` on one line. Expand brace-less `if`s when porting.

## Deviations — server (`packages/backdesk`, everything but the Sequelize connector)

What the server does differently from, or in addition to, the contract above.

**Public API**

- New option `silent: true` (no console output at boot; used by the tests).
- Boot message: `Backdesk is ready (N users from the "users" option)`, with `publicUrl` when
  given, or a hint to add `users` / `auth` when nothing is configured.
- The returned router carries `router.backdesk = { ready, store, getLicense() }`, and the
  module exposes `backdesk.memoryStore()` and `backdesk.hashPassword(password)`. The package
  has a bin: `npx backdesk hash [password]`.
- Sessions and agent keys are random opaque tokens whose SHA-256 is stored. The secret is the
  HMAC key of the login codes and of the credentials fingerprint of the sessions.
- New dependency: `qs` (the data API parses its query string itself, see below).
- Options `modelSettings: { <slug>: settings }` and `dashboards: [{ name, slug?, blocks }]`
  (`src/app/declared.js`): how the models and the dashboards look. They are read once at boot
  into `conf.modelSettings` (Map) and `conf.dashboards`, served from memory, and never stored:
  there is no editor in the UI and no write endpoint. Invalid parts are skipped with a
  `console.warn`; nothing here throws or fails `ready`.
  - **Model settings**: `singular_name`, `plural_name`, `reference_fields`, `list_view_fields`
    (names or `{ type: 'field' | 'action', name }`), `item_view_fields`, `fields[]`
    (`{ name, display_name, display_type: 'image' | 'currency' | 'bytes' | 'tags' | 'text',
    currency_code, amounts_in_cents, access }`; `tags` shows and edits a list of texts as labels,
    also when it is kept in a JSON column; `text` edits a long text in a box of several lines), `actions[]` (`{ code, label, is_inline, inline_conf }`),
    `overview[]`.
    The effective settings of a model = zero-config, then what is declared (`effectiveSettings`).
  - **Access to the fields** (`src/fields.js`, `readFieldAccess` in `src/app/declared.js`, read
    first at boot, kept in `modelConfig.fieldAccess`). One key per field,
    `fields: [{ name, access }]`, on one scale:

    | `access` | Described | Value sent | Queried (filter, search, sort, aggregate, export) | Written |
    | --- | --- | --- | --- | --- |
    | `write` (default) | yes | yes | yes | yes |
    | `read` | yes | yes | yes | no |
    | `reveal` | yes | `{ type: 'masked' }`, and one value at a time to an admin who confirms who they are | no | no |
    | `masked` | yes | `{ type: 'masked' }` | no | no |
    | `hidden` | no | no | no | no |

    Without a declared `access`, a field is `read` when the ORM writes it itself (the
    `createdAt`, `updatedAt` and `deletedAt` of its `timestamps`, under the names the model gives
    them: `getManagedFields` of the connectors; a date column that only looks like one stays
    `write`), `hidden` when the model keeps it out of its own
    queries (Mongoose `select: false`, `attributes` of a Sequelize default scope), `masked` when
    it is a text or binary field whose name is the one of a secret (a word among `password`,
    `passwd`, `pwd`, `secret`, `token`, `hash`, `salt`, or `api key` / `private key`:
    `reset_token` and `passwordHash` are, `hashtags` and `tokens_used` are not), else `write`.
    A primary key is `write` or `read`. A nested object can be named as a whole. The fields
    closed without being asked for are listed once in the console at boot.
    The connectors enforce it: `getModelProperties` leaves the hidden fields out and gives the
    others their `access` (when it is not `write`); a masked value is replaced in the list and
    the record by `{ type: 'masked' }` (an empty one stays empty); a filter on a masked or
    hidden field is refused (403), it is not searched, not sorted on, not aggregated, not
    exported, never the label of a reference; a write that is not at the `write` level is
    refused (403 `The field "x" cannot be written`). An agent sees `reveal` as `masked`.
    What still reads everything: the code of the host app (the `filter` of an action gets whole
    records, a `query` returns what it wants) and the free queries of an agent key
    (`can_query`), which read the database itself.
  - **Reveal** (`src/data/reveal.js`): `POST /api/models/:model/:id/reveal`
    `{ field, password }` or `{ field, code }` -> `{ value }`. Only a field at the `reveal`
    level (403 `not_revealable` otherwise, the same for a field that does not exist), only an
    admin (403 `not_authorized`), and only after `auth.confirmIdentity`: the password of the
    `users` option, or for an account without password a sign-in code (`POST /api/auth/code`,
    then `code`). 403 `invalid_confirmation`; 429 `too_many_attempts` after 5 wrong answers per
    email and IP in 15 minutes, or 20 per email whatever the IP; 403 `confirmation_unavailable` with the `auth` option or an
    account that only signs in with SSO. Nothing is remembered: every reveal asks again. Each
    one writes a `reveal` entry in the audit trail (user, record, field name, never the value).
    The bootstrap tells the UI how the user confirms: `confirm_with: 'password' | 'code' | null`.
  - **Blocks** (`src/app/blocks.js`), for the dashboards and for the `overview` of a model
    (the tab of a record page). There is ONE way to make a chart: a `query` function of the
    host app, written in the block. The declarative chart queries, the two chart engines of
    the connectors, `POST /query`, the `charts` option and `POST /charts/:code` are gone.

    | `type` | Other keys | `query` returns |
    | --- | --- | --- |
    | `number` | | a number |
    | `objective` | `target` | a number |
    | `pie` | | `[{ key, value }]` (or `{ key: value }`) |
    | `ranking` | | `[{ key, value, model?, id? }]` (a row with `model` + `id` links to the record) |
    | `line`, `bar` | `timeframes: true` (day / week / month / year selector), `timeframe` (default) | `[{ key, value }]`, or several numbers per row = one series each |
    | `map` | | `[{ lat, lng, value? }]` |
    | `list` | `model`, `filters` | no query: the records of the model, through the data API |
    | `fields` | `fields: [names]` | overview only: fields of the record |

    Every block takes `title` (required), `description`, `x` / `y` / `w` / `h` (optional) and
    `currency` + `cents` (amounts). A chart with `refresh: <seconds>` (5 at least) is live:
    the UI runs its query again at that pace while the page is visible (`data.chart_refresh`).
    A chart with `cache: <seconds>` runs once for everybody during that time (in memory, by
    block, period and record; a query already running is awaited; a failure is not kept).
    In an overview, the filter value `'{record.id}'` of a `list` is replaced by the UI with
    the id of the record. `query({ user, timeframe, record })`: `user` =
    `{ _id, email, firstname, lastname, role }`; `record` = `{ model, id }` in an overview (the
    record that is displayed), else `null`; called by an agent (MCP `run_chart`), `user` is
    `null` and `agent` = `{ key_id, name }`.
  - **Served to the UI** as legacy grid items (`chart` / `datalist` / `wrapper` / `field`,
    `data.chart_type` = `single_value` | `objective` | `pie` | `ranking` | `line` | `bar` |
    `map_point`, `data.chart_currency`, `data.chart_objective`…), without the functions. The
    queries stay on the server in `conf.queries` (Map block id -> `{ type, query, dashboard |
    model }`); block ids are hashes of the slug and the index, the same in every environment.
  - **Running a chart**: `POST /app/blocks/:id/query`. Allowed to whoever can see the
    dashboard of the block (`canAccessDashboard`) or, for an overview, the model
    (`canAccessModel`): the server does not know what a query reads. The result is checked
    and turned into the `chart` object the UI draws (`formatResult`): `500 invalid_result`
    with what the type expects, `500 query_failed` when the query throws (the error is only
    logged on the server).
  - **Dashboards**: `_id` = hash of the slug (the same in every environment), `order` = index.
  - **Layout** (`layoutBlocks`): `x` / `y` are optional. Blocks without a position flow left
    to right on the 12 columns and wrap, below the blocks placed by hand; `w` / `h` default per
    type.
- `GET /agent_requests`: each request also carries `items: [{ id, label }]` for its first 5
  records, the label being the reference fields of the model (one `/refs` query per model), so
  that whoever approves reads a name and not an id.
- MCP: `aggregate` is one database query (`api.modelAggregate(model, { operation: count | sum |
  avg | min | max, field, group_by, filters, limit })`, in each connector, fields whitelisted
  against the model), scoped by the models of the key. `list_charts` / `run_chart` give the
  charts of the dashboards to a key that has access to every model.
- MCP free queries: a key created with `can_query: true` (refused unless `models` is `['*']`,
  never the default) gets one more tool, `sql_query` (Sequelize) or `mongo_aggregate`
  (Mongoose), backed by `api.rawQuery` (`controllers/raw-query.js` of each connector).
  SQL: one statement starting with `SELECT` / `WITH`, no `;`, run as
  `SELECT * FROM (<query>) AS bd_query LIMIT n` (only a row-returning query is valid in a
  subquery, on every dialect) inside a transaction that is `READ ONLY` on PostgreSQL / MySQL /
  MariaDB, with a statement timeout there. MongoDB: `$out`, `$merge`, `$function`,
  `$accumulator`, `$where` and the admin stages are refused at any depth, `maxTimeMS`, a final
  `$limit`; `{ $date }` and `{ $oid }` are revived. 500 rows and 400 KB at most. Not limited:
  which tables, collections and columns are read. `list_models` / `describe_model` return the
  table or collection of each model (`api.getModelStorage`).
- Options `name` and `logo`: the only source of the name and the logo of the admin panel
  (`state.getApp()` reads the configuration; the `app` setting is gone).

**Store interface** (additive)

- `find` / `count` also accept `refPrefix` (exact prefix on `ref`, written as a range, not
  `LIKE`) and `updatedAfter`; an index `(type, updated_at)` is created.
- `update(type, id, patch, { touch: false })` keeps `updated_at`.
- `data` is always plain JSON: dates come back as ISO strings on every adapter.
- More types than listed: `feed_inbox` (ref = user id, `{ unread: [activity ids] }`,
  the "updates" of a user), and settings with fixed ids (`setting_secret`,
  `setting_license`, `setting_public_url`).
- `feed.ref` = `"<model>:<item id>"` for an entry about one item, `"<model>:*"` otherwise.

**Auth**

- Error codes: `401 invalid_credentials`, `429 too_many_attempts`, `400 invalid_request`,
  `400 external_auth`, `400 not_configured`, `402 license_required`, `403 csrf`.
- `publicUrl` (or the URL learned from a signed-in admin request) is only used for the MCP URL
  shown to the admins: no link is emailed anymore.
- With password hashes in `users`, a dummy scrypt verification runs for the emails that have
  none, so that the response time does not tell which emails exist.

**App API**

- A custom role never grants the `settings` section. Dashboards are either visible or hidden
  for a role, per slug: nobody edits them. `can_configure`, `configurable_models` and
  `can_add_models` are gone.
- `bootstrap.models` only lists the models the user can access, plus the models referenced by
  them (flag `reference_only: true`, no permission, no action / segment). Every model also
  carries `reference_only: false`. `relationships` no longer contain the ORM model object and
  are limited to accessible models.
- Responses that were empty in the legacy now carry the object when useful:
  `POST /feed` -> `{ activity }`, `PUT /account` -> `{ user }`. Others answer `{}`.
- Dashboard permissions of a custom role are keyed by dashboard slug (stable across
  environments), not by id.
- Zero-config model settings (`src/app/declared.js`): a model that declares none gets guessed `reference_fields` (first match among `firstname` +
  `lastname`, `name`, `title`, `label`, `fullname`, `displayname`, `username`, `subject`, `email`,
  `number`, `reference`, `code`, `slug`, else the first plain text field; never an enum, a
  reference, a primary key, a field that looks like a secret, a picture, a URL or a long text) and
  guessed `list_view_fields` (first-level fields minus the masked ones and the JSON / Mixed /
  object fields; `[]` = all when nothing is left out).

**Data API**

- The query string of `GET /models/:model`, `/refs`, `/autocomplete`, `/:id` is parsed by the
  server with `qs` (independent of the host's "query parser", up to 1000 ids). `order` may be
  JSON or `order[0][0]=…`; a single `ids=1` is accepted.
- `search` also finds the records whose referenced record matches, by the fields that label it
  (the name the list shows for the reference): one more query per reference column, at most 500
  referenced records each. The id of a referenced record is not searched.
- `is_one_of` takes a list as `value` (1 to 100 scalars, none null) and `is_between` its two
  bounds, both included (`[from, to]`: numbers, dates, texts).
- Dates (`src/dates.js`). A day written without a time (`"2026-12-05"`) on a date and time field
  is the whole day: `is` and `is_not` compare the day, `is_before` stops before it starts,
  `is_after` starts after it ends, and `is_between` goes from the start of the first day to the
  end of the last. A value with a time is compared as an instant. The periods without value are
  `is_today`, `was_yesterday`, `is_in_last_7_days`, `is_in_last_30_days` (today included),
  `is_in_current_week` / `_month` / `_year` and `was_in_previous_week` / `_month` / `_year`.
  Days and periods are the ones of the server (its time zone), and a week runs from Monday to
  Sunday (ISO 8601). The UI sends a day as `YYYY-MM-DD`, never as an instant of the browser.
- `POST /models/:model/export_csv` takes `{ data: { ids } }` (the selected records) or
  `{ data: { all: true, search?, filters?, segment?, fields? } }`: every record of a list as it
  is searched, filtered and cut by a segment. The server pages through the list itself
  (`modelGetAll`, 1000 at a time) to collect the ids, so the result is the one of the list.
  `fields` are the columns of the list (they decide which references the search goes through).
  10,000 records at most; the answer carries `count` and `truncated`. A segment needs
  `can_use_segments`, like in the list.
- `filters` are validated (400 `Invalid filters`): known operators, scalar values, fields that
  are not operators, depth 5, 100 rules, 500 characters per value.
- `PUT /models/:model/:id` (Mongoose) refuses keys starting with `$` and applies `$set`.
- A segment needs `can_use_segments`; `canCreate` / `canUpdate` / `canDelete` options apply to
  everyone, admins included.
- The `AM-Ref-Fields` header is ignored: the fields that label a referenced record are rebuilt
  on the server, once, from the `reference_fields` declared or guessed (`src/data/ref-fields.js`),
  on list, item, `/refs` and `/autocomplete`. The legacy read whatever the browser asked for,
  which let any user read any field of any referenced model.
- `GET /models/:model/actions` returns copies of the action configs without `handler` / `filter`.
- Action handlers receive `attrs.user = { _id, email, firstname, lastname }` (human) or
  `attrs.agent` (agent).
- CSV export: cells starting with `= + - @` are prefixed with `'`; objects are JSON-encoded.

**UI serving**

- `index.html` gets a per-request CSP nonce on every `<script>` and these headers:
  `Content-Security-Policy` (`script-src 'self' 'nonce-…'`, `style-src 'self' 'unsafe-inline' https:`,
  `img-src 'self' data: blob: https:`, `font-src 'self' data: https:`, `connect-src 'self'`,
  `worker-src 'self' blob:`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`,
  `Referrer-Policy: no-referrer`, `Cache-Control: no-cache`. **Scripts loaded from a CDN and
  `eval` are blocked.**
- `window.__BACKDESK__.base` is `"/"` when mounted at the root.
- A missing file under `<mount>/assets/` answers 404; every other GET falls back to `index.html`.
