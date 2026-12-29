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

[Website](https://backdesk.dev) · [Documentation](https://backdesk.dev/docs/) · [Pricing](https://backdesk.dev/pricing/) · [llms.txt](https://backdesk.dev/llms.txt)

![A dashboard of the demo: revenue, paying customers, invoices paid per month](https://raw.githubusercontent.com/backdeskhq/backdesk/main/docs/screenshots/dashboard.png)

## Install

```bash
npm install backdesk
```

```js
const backdesk = require('backdesk');
app.use('/admin', backdesk({
  models: [User, Order], // Mongoose or Sequelize models
  users: [
    { email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }
  ]
}));
```

Start your app, open `/admin` and sign in. Who has access is part of your code, so it is
the same in every environment. Without `users` (or `auth`), the admin panel shows the
snippet to add and nobody can sign in.

Requirements: Node >= 18, Express 4 or 5, Mongoose >= 5.9 or Sequelize >= 6. The package
ships its TypeScript types (`import type { Options } from 'backdesk'`).

### Without models: straight from the database

An app written with Prisma, Drizzle, TypeORM, Kysely or plain SQL has no model to pass. Give
the URL of its database instead: the tables, their columns, keys and foreign keys are read at
boot.

```bash
npm install backdesk sequelize pg   # or mysql2, mariadb, sqlite3
```

```js
app.use('/admin', backdesk({
  database: process.env.DATABASE_URL, // postgres://…, mysql://…, sqlite:/path/to/file.sqlite
  users: [
    { email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }
  ]
}));
```

Sequelize is only the engine Backdesk talks to the database with: you write no model. See
"Direct connection" below for what is read and what is written.

### In Next.js, Hono or another framework: `backdesk.web`

`backdesk.web(options)` is the same panel as a fetch handler, `async (Request) => Response`.
It takes the same options, plus `basePath` (where you serve it) and `trustProxy`.

```js
// Next.js: app/admin/[[...path]]/route.js
import backdesk from 'backdesk';

const admin = backdesk.web({
  database: process.env.DATABASE_URL,
  basePath: '/admin',
  trustProxy: 1, // behind a platform or a proxy (see "Behind a reverse proxy")
  users: [{ email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }]
});

export { admin as GET, admin as POST, admin as PUT, admin as DELETE };
```

```js
// next.config.mjs: Backdesk serves its own files, it must not be bundled
export default { serverExternalPackages: ['backdesk'] };
```

```js
// Hono
app.all('/admin', c => admin(c.req.raw));
app.all('/admin/*', c => admin(c.req.raw));
```

The panel is built at the first request, not when the file is loaded, so a build that has no
access to the database still passes. It needs the Node.js runtime (not an edge runtime) and a
process that stays up between requests to keep its connections: on a serverless platform each
cold start reads the tables again.

### Without any app: `npx backdesk start`

For another language, or to keep the panel apart, it runs as a server of its own. The
options go in a `backdesk.config.js` file next to your app:

```js
// backdesk.config.js
module.exports = {
  database: process.env.DATABASE_URL,
  users: [{ email: 'you@acme.com', role: 'admin', password: process.env.ADMIN_PASSWORD }],
  port: 3000
};
```

```bash
npx backdesk start        # --config <file>, --port <port>, --host <host>
```

The file exports the options of this page (`database` or `models`), as an object or as a
function, possibly async, that returns them. Three more keys set the server: `port` (default
`3000`, or the `PORT` variable), `host`, and `trustProxy` (the value of Express's
`trust proxy`, to set behind a reverse proxy). Without a file, three environment variables
are enough: `DATABASE_URL`, `BACKDESK_ADMIN_EMAIL` and `BACKDESK_ADMIN_PASSWORD`.

The full documentation is on [backdesk.dev/docs](https://backdesk.dev/docs/). This page is the reference of the options.

## Options

One of `models` or `database` is required (never both), and one of `users` or `auth` (never both).

| Option | Type | Default | Notes |
| --- | --- | --- | --- |
| `models` | array | — | ORM models, or `{ model, slug, actions, segments, options }` objects (see below). Mongoose vs Sequelize is detected from the first model. |
| `database` | string or `{ url, tables?, exclude?, tableOptions?, options? }` | — | Instead of `models`: the URL of a PostgreSQL, MySQL, MariaDB or SQLite database, whose tables are read at boot (see "Direct connection"). |
| `name` | string | `'Admin'` | Name of the admin panel, shown in the sidebar, the login page and the browser tab. |
| `logo` | string | none | Logo shown next to the name: an `https://` URL or a `data:image/…` URL of 100 KB at most. |
| `locale` | string | the browser's language | Language of the interface for the users who chose none in their account: `'en'`, `'zh'`, `'hi'`, `'es'`, `'fr'`, `'ar'`, `'bn'`, `'pt'`, `'ru'` or `'ur'` (English, Chinese, Hindi, Spanish, French, Arabic, Bengali, Portuguese, Russian, Urdu). The names of your models and fields are shown as you wrote them. |
| `license` | string | `process.env.BACKDESK_LICENSE` | License key. It can also be pasted in Settings → License. |
| `users` | `[{ email, role, password?, emailCode?, firstname?, lastname? }]` | none | Who can sign in (see "Users and roles"). |
| `roles` | `{ <key>: { name?, sections?, models, dashboards? } }` | none | Custom roles (Pro), given to users by their key. |
| `auth` | `async (req) => ({ email, role, firstname?, lastname? }) \| null` | none | Your own login instead of `users` (see "Using your own login"). |
| `loginUrl`, `logoutUrl` | string | none | With `auth`: the sign-in page of your app and where "Log out" goes. A path or an https URL; `{url}` is replaced by the page to come back to. |
| `mailer` | `async ({ type, to, subject, text, html, code }) => {}` | none | Sends the sign-in codes (`type: 'login_code'`) of the users with `emailCode`. |
| `secret` | string (16+ chars) | generated, stored in `_backdesk` | Signs the sign-in codes and ties each session to the credentials it was opened with. |
| `publicUrl` | string | derived from the request | Absolute URL of the mount point (`https://app.example.com/admin`), shown to admins as the MCP URL. |
| `sso` | `{ google, microsoft, okta, github, oidc }` | none | **Pro.** Single sign-on, each provider with `clientId` / `clientSecret` (plus `tenant`, `domain` or `issuer`). The provider proves the identity, `users` still gives the role. Redirect URL to register: `<publicUrl>/api/auth/sso/<provider>/callback`. |
| `authorizedIps` | string[] | none | **Pro.** Only these IPs or IPv4 ranges (`'198.51.100.0/24'`, matched against `req.ip`) reach the API and the MCP endpoint. Without a license every request is refused, rather than letting everyone in. |
| `store` | object | auto | Custom storage adapter (`backdesk.memoryStore()` for tests). |
| `silent` | boolean | `false` | No console output at boot. |
| `modelSettings` | `{ <model slug>: settings }` | none | Names, columns, field formats and overview page of the models (see "Display: model settings and dashboards"). |
| `dashboards` | `[{ name, slug?, blocks }]` | none | The dashboards. They only exist in your code. |

The mount path is not an option: mount the router wherever you want (`/admin`,
`/internal/back-office`…).

### Models

```js
backdesk({
  models: [
    User, // a raw model: its slug is the slugified model name ("user")
    {
      model: Order,
      slug: 'orders',
      options: { canCreate: true, canUpdate: true, canDelete: false },
      // A segment is a saved query, shown above the list (Mongoose: a filter, Sequelize: a where clause)
      segments: [{ label: 'Waiting for payment', code: 'pending', query: { status: 'pending' } }],
      // An action is a business operation run from the list or from an item
      actions: [{
        label: 'Mark as shipped',
        code: 'mark_as_shipped',
        target: ['item', 'bulk'],
        filter: order => order.status === 'paid',   // optional: when to offer it
        approval: 'required',                       // for AI agents: 'required' (default) or 'none'
        handler: async (attrs, success, error) => {
          // attrs = { ids, data, whereClause, user?, agent? }
          await Order.updateMany({ _id: { $in: attrs.ids } }, { status: 'shipped' });
          success({ message: 'Shipped', reload: true });
        }
      }]
    }
  ]
});
```

### Direct connection

With `database`, each table that has a primary key becomes a model named after it, with the
slug `slugify(table)` (`User` → `user`, `order_items` → `order_items`). `modelSettings`,
`dashboards`, roles and agents work as with models.

```js
backdesk({
  database: {
    url: process.env.DATABASE_URL,
    tables: ['User', 'Order'],          // only these tables (default: all of them)
    exclude: ['audit_log'],             // or all but these
    // Per table, what an entry of `models` takes: slug, actions, segments, options
    tableOptions: {
      Order: {
        slug: 'orders',
        options: { canDelete: false },
        segments: [{ label: 'Waiting for payment', code: 'pending', query: { status: 'pending' } }],
        actions: [{
          label: 'Mark as shipped',
          code: 'mark_as_shipped',
          target: ['item', 'bulk'],
          handler: async (attrs, success) => {
            await prisma.order.updateMany({ where: { id: { in: attrs.ids } }, data: { status: 'shipped' } });
            success({ message: 'Shipped', reload: true });
          }
        }]
      }
    },
    options: { dialectOptions: { ssl: { require: true } } } // options of the Sequelize constructor
  }
});
```

What is read: the columns and their types (enums, JSON and PostgreSQL arrays included), what
is required, the primary keys (composite ones too) and the foreign keys of one column, shown
as links. Left out: the tables without a primary key, the tables of migration tools
(`_prisma_migrations`, `knex_migrations`…), binary columns, and the schemas other than the
default one. The tables are read once at boot: restart after a migration.

What is written: the panel talks to the database, not to your ORM, so **the validations and
hooks of your code do not run**; the constraints of the database do (`NOT NULL`, unique,
foreign keys). Three things an ORM usually does are done for you:

- `createdAt` / `created_at` and `updatedAt` / `updated_at` date columns are set at each
  write, and read-only in the forms;
- a text or UUID primary key without a default in the database (Prisma's `@default(cuid())`
  or `@default(uuid())`, computed by its client) gets a random UUID when the form leaves it
  empty;
- on PostgreSQL, `timestamp without time zone` columns are read and written as UTC, as Prisma
  and Drizzle do.

For business rules on a write, close the table (`options: { canUpdate: false }`) and expose
an action whose handler calls your own code.

### Display: model settings and dashboards

Without any configuration, Backdesk guesses the essentials from your models: the field that
names an item (`name`, `title`, `email`, `firstname` + `lastname`, `number`… so that relations
and the activity feed show "Acme Inc." instead of an id), and the columns of the lists (every
first-level field, except the ones that look like secrets and the JSON blocks).

`modelSettings` and `dashboards` declare the rest. There is no editor in the UI: how the panel
looks only comes from your code, like `users` and `roles`, so it is the same in development,
staging and production, and nothing of it is stored. Write it yourself, or ask your AI coding
assistant to do it (the options are described for it in [llms.txt](https://backdesk.dev/llms.txt)):

```js
backdesk({
  models: [Customer, Order],
  // By model slug. Every key is optional: what you leave out is guessed from the model.
  modelSettings: {
    orders: {
      singular_name: 'Order',
      plural_name: 'Orders',
      reference_fields: ['reference'],                 // the name of an item, wherever it is referenced
      list_view_fields: ['reference', 'customer', 'total', 'status', { type: 'action', name: 'mark_as_shipped' }],
      item_view_fields: ['reference', 'customer', 'total', 'status', 'created_at'],
      fields: [
        // display_type: 'image' | 'currency' | 'bytes' | 'tags' (a list of texts, as labels) | 'text' (a long text)
        { name: 'total', display_name: 'Total', display_type: 'currency', currency_code: 'EUR', amounts_in_cents: true },
        // access: 'write' | 'read' | 'reveal' | 'masked' | 'hidden' (see "Sensitive fields" below)
        { name: 'stripe_id', access: 'read' },
        { name: 'api_token', access: 'reveal' }
      ],
      // An action as a button in the list
      actions: [{ code: 'mark_as_shipped', is_inline: true, inline_conf: { variant: 'primary', label: 'Ship' } }],
      // The "Overview" tab of an order: groups of its fields, and charts or lists like in a dashboard
      overview: [
        { type: 'fields', title: 'Order', fields: ['reference', 'status', 'total'] },
        // `record` is the order that is displayed
        { type: 'number', title: 'Other orders of this customer', query: async ({ record }) => {
          const order = await Order.findByPk(record.id);
          return Order.count({ where: { customer_id: order.customer_id } }) - 1;
        } }
      ]
    }
  },
  dashboards: [{
    name: 'Sales',
    // A chart is a `query` function: any query of yours. Only the shape of what it returns is checked.
    // The position is optional: blocks flow in rows of 12 columns.
    blocks: [
      { type: 'number', title: 'Revenue', currency: 'EUR', cents: true, query: () => Order.sum('total') },
      { type: 'number', title: 'Orders', query: () => Order.count() },
      { type: 'bar', title: 'Orders per month', w: 8, query: () => ordersPerMonth() },     // [{ key: '2026-01', value: 12 }, …]
      { type: 'pie', title: 'By status', w: 4, query: () => Order.count({ group: ['status'] })
        .then(rows => rows.map(row => ({ key: row.status, value: row.count }))) },
      { type: 'list', title: 'Waiting for payment', model: 'orders', filters: { operator: 'and', list: [{ field: 'status', operator: 'is', value: 'pending' }] } }
    ]
  }]
});
```

**Sensitive fields.** Each field has one `access` level, from the most open to the most closed:

| `access` | In the panel |
| --- | --- |
| `write` | Shown and edited. The default. |
| `read` | Shown, never edited. |
| `reveal` | Shown as `••••••••`. An admin can reveal the value of one record after typing their password again; each reveal is written in the audit trail. |
| `masked` | Shown as `••••••••`: you see that the field exists and whether it is filled, never its value. |
| `hidden` | Does not exist: not shown, not described to the agents. |

The dates your ORM writes itself (`createdAt`, `updatedAt`, `deletedAt` of its `timestamps`) are `read` unless you
declare them otherwise.

From `reveal` down, the value stays in your database: it is not sent to the browser, not exported, not searched, and
neither the API nor an agent can read, filter on or write it. Without any setting, the text fields named like a secret
(`password`, `token`, `hash`, `secret`, `salt`, `api_key`…) are `masked`, and the fields your model already keeps out
of its queries (Mongoose `select: false`, a Sequelize default scope) are `hidden`. They are listed in the console when
the app starts; to change one, declare it: `fields: [{ name: 'api_token', access: 'reveal' }]`. To change a masked
value (a password), write an action of the model (see [Models](#models)) rather than a form field.

**Filters.** A `list` block, the filter builder of the lists and the tools of the agents share one format:
`{ operator: 'and' | 'or', list: [{ field, operator, value } | a nested group] }`. Operators: `is`, `is_not`,
`is_one_of` (a list), `is_between` (`[from, to]`, both included), `is_greater_than`, `is_less_than`, `is_before`,
`is_after`, `starts_with`, `ends_with`, `contains`, `not_contains`, `is_true`, `is_false`, `is_present`, `is_blank`,
and the periods `is_today`, `was_yesterday`, `is_in_last_7_days`, `is_in_last_30_days`, `is_in_current_week` /
`_month` / `_year`, `was_in_previous_week` / `_month` / `_year`. On a date and time field, a day such as
`'2026-12-05'` means the whole day. Days and periods are the ones of your server, and a week runs from Monday to
Sunday.

**Layout.** A dashboard, like an overview page, is a grid of 12 columns. Give a block a width (`w`) and a height
(`h`), or nothing at all: each type has a default size, and the blocks are placed left to right, starting a new row
when one does not fit. Add `x` and `y` to place a block by hand; the blocks without a position then go below.

**Blocks.** Every block takes a `title`, and optionally a `description`, a size and a position. Amounts are shown
as money with `currency: 'USD'` (add `cents: true` when the numbers are in cents). A chart with
`refresh: 30` is live: its query runs again every 30 seconds while the page is visible (5 seconds
at least). `cache: 60` runs a query once a minute for everybody (not for a query that depends on the
`user`). In an overview, a `list` can be about the record: the filter value `'{record.id}'` is its id.

| `type` | What `query` returns | Options |
| --- | --- | --- |
| `number` | a number | |
| `objective` | a number | `target` |
| `pie` | `[{ key, value }]`, or an object `{ key: value }` | |
| `ranking` | `[{ key, value, model?, id? }]` (`model` + `id` link the row to a record) | |
| `line`, `bar` | `[{ key, value }]`, or several numbers per row (one series each) | `timeframes: true` shows the day / week / month / year selector, `timeframe` is the default one |
| `map` | `[{ lat, lng, value? }]`, on a world map | |
| `list` | no query: the records of `model`, with optional `filters` | `model`, `filters` |
| `fields` | no query: fields of the record, in an overview only | `fields` |

`query` receives `{ user, timeframe, record }`: who is looking (`{ _id, email, firstname, lastname, role }`), the
period chosen in the selector, and in an overview the record that is displayed (`{ model, id }`). The query is
free: use your ORM, raw SQL, an aggregation pipeline or another API.

Seeing a dashboard is what allows someone to run its charts (for an overview: having access to the model).
Backdesk cannot know what a query reads, so do not put a sensitive number in a dashboard everybody sees: a custom
role can hide a dashboard (see "Users and roles"). A query that throws is logged on your server and the chart shows
a generic message; a result of the wrong shape says what was expected.

A complete example: [`examples/sqlite/display.js`](../../examples/sqlite/display.js).

Your code is the only source:

- to change a column, a label, a chart or a dashboard, edit the options and deploy. A dashboard keeps the same
  id and slug in every environment, so links and role rules keep working;
- a mistake (unknown model, field or block type, missing `query`…) is reported with a warning in the console and skipped:
  it never prevents your app from starting.

## What is stored, and where

One collection (MongoDB) or table (SQL) named `_backdesk`, created at the first boot in the
database of the models you passed (or in the one of the `database` option). It holds the sessions, user profiles (name, picture), the
activity feed, agent keys and logs, the generated secret and, if you pasted it in the UI, the
license key. Users, roles, model settings and dashboards are not stored: they are your code.
Your own tables are never altered.

Backdesk reaches your ORM through your models: it never loads its own copy of Mongoose or
Sequelize. Only the `database` option, where there is no model, opens a connection of its own.

## Users and roles

Users and roles are configuration, not data: nothing to recreate in dev, staging and
production. Either list them (`users`) or plug your own login (`auth`).

```js
backdesk({
  models,
  roles: {
    support: {
      name: 'Support',
      sections: ['data', 'collaboration'],
      models: { orders: 'read', users: { update: ['email', 'phone'], actions: ['refund'] } }
    }
  },
  users: [
    { email: 'ada@acme.com', role: 'admin', password: process.env.ADA_PASSWORD },
    { email: 'max@acme.com', role: 'member', emailCode: true },
    { email: 'sam@acme.com', role: 'support', password: 'scrypt$32768$8$1$…', emailCode: true }
  ],
  mailer: async ({ to, subject, text, html }) => { /* send it */ }
});
```

- **`password`**: plain text, meant to come from an environment variable, or a scrypt hash
  that can be committed (`npx backdesk hash`, or `await backdesk.hashPassword(password)`).
- **`emailCode`**: per user, `false` by default. The user signs in with a 6-digit code sent
  by the `mailer` (10 minutes, single use, 5 attempts). Alone, or on top of a password.
- A user with neither (a missing environment variable, no `mailer`) cannot sign in: a
  warning is printed at boot, the app keeps running.
- **Roles**: `admin` (everything, settings included), `member` (all the data, dashboards
  and conversations, no settings), or the key of a custom role.
- **Custom roles** (Pro), in `roles`: `sections` (`data`, `dashboard`, `collaboration`),
  `models` per slug (`'read'`, `'write'`, `false`, or
  `{ create, update, delete, actions, segments }` where `update`, `actions` and
  `segments` take `true` or a list; `'*'` is the level of the models that are not listed,
  which are closed otherwise), and `dashboards` per slug (`true` or `false`, `'*'` for the
  others; every dashboard is visible by default).
- The Users and Roles pages of the settings are read-only: to change something, edit the
  options and deploy. A user removed from the list, or whose password changed, is signed
  out at their next request.
- Permissions are computed on the server on every request.

Security: the session is a random token in an `httpOnly`, `SameSite=Lax` cookie scoped to
the mount path (only its SHA-256 is stored, 30 days sliding); every write needs the
`X-Requested-With` header; 5 failed logins per email and IP lock the pair for 15 minutes, and
20 per email lock it from every IP; only an HMAC of a sign-in code is stored.

**Behind a reverse proxy** (nginx, a load balancer, a PaaS), tell Express to trust it:
`app.set('trust proxy', 1)` (with `backdesk.web` or `backdesk start`, the `trustProxy: 1` option). Without it every visitor is seen with the address of the proxy:
the limit of failed logins is shared by everyone, `authorizedIps` cannot work and the session
cookie is not marked `Secure`. Backdesk warns in the console when it sees this.

### Using your own login

```js
backdesk({
  models,
  auth: async req => {
    const user = await getMyAppUser(req);       // your session, your SSO...
    if (!user || !user.isStaff) {
      return null;                              // 401
    }
    return { email: user.email, role: user.isAdmin ? 'admin' : 'member', firstname: user.firstname, lastname: user.lastname };
  }
});
```

The function is called on every request and must return who the visitor is **and their
role** (`'admin'`, `'member'` or the key of a custom role). Without a valid `email` or a
known `role`, access is refused: nobody gets a default role. Backdesk shows no login page
in this mode.

## Audit trail

Every create, update, delete and action done through Backdesk is recorded by the server
(who, what, which records) and shown in the activity feed, next to the conversations your
team has about a record.

## AI agents (MCP) — Pro

Backdesk exposes an MCP server at `<mount>/mcp` (streamable HTTP). Create an agent key in
Settings → Agents, choose the models it can read and whether it may propose actions, then
add it to your MCP client:

```json
{
  "mcpServers": {
    "my-admin": {
      "url": "https://app.example.com/admin/mcp",
      "headers": { "Authorization": "Bearer bd_agent_…" }
    }
  }
}
```

- Tools: `list_models`, `describe_model`, `query_records`, `get_record`, `aggregate` (count, sum, average, min, max in one database query, with filters and a group by), `list_charts`,
  `run_chart`, `run_action`, `get_action_request`.
- `list_charts` and `run_chart` give an agent the charts of your dashboards (the queries you
  wrote), for totals and trends. They need a key with access to every model. `query` then
  receives `user: null` and `agent: { key_id, name }`.
- A key created with **Free queries** (off by default, only with all the models) adds `sql_query`
  (Sequelize: one read-only `SELECT`, run as a subquery and, on PostgreSQL / MySQL / MariaDB, in a
  read-only transaction) or `mongo_aggregate` (Mongoose: a pipeline without `$out`, `$merge`,
  `$function`, `$where`). 500 rows at most, every query logged. Such a key reads every table and
  column your database user can read, not only your models, masked and hidden fields included.
- Records are **read-only** for agents. An agent can only *propose* your business actions:
  each proposal waits for a human approval in Backdesk, unless the action is declared with
  `approval: 'none'`.
- A key is an opaque token shown once; only its hash is stored. Revoking it is immediate.
  Every call is logged.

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

## License

Backdesk is free to use, for any number of users. A Pro license adds:

| | Free | Pro (one-time purchase) |
| --- | --- | --- |
| Data, filters, segments, actions, CSV export | yes | yes |
| Dashboards and charts, activity feed | yes | yes |
| Unlimited users | yes | yes |
| Custom roles (per-model permissions) | no | yes |
| AI agents: MCP server, agent keys, approvals, logs | no | yes |
| IP allow-list (`authorizedIps`) | no | yes |
| Single sign-on (`sso`: Google, Microsoft, Okta, GitHub, OpenID Connect) | no | yes |

A Pro license is a key you buy once. Paste it in Settings → License, or pass it at boot:

```js
backdesk({ models, license: process.env.BACKDESK_LICENSE });
```

The key is verified **offline** (Ed25519 signature): Backdesk never calls home. A key never
expires and works with every version of the package.

The source is available but this is not open source software: see [LICENSE.md](./LICENSE.md).

## Development

```bash
npm test --workspace packages/backdesk     # jest + supertest (in-memory MongoDB and SQLite)
npm run build:ui                           # builds packages/ui into packages/backdesk/ui
node examples/mongoose/server.js           # demo on an in-memory MongoDB, http://localhost:3051/admin
```
