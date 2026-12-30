# Changelog

What changes for the people who install Backdesk, version by version. "Behaviour changes" are the
ones to read before an upgrade: what an existing installation does differently without touching its
configuration.

## 0.4.1 (2026-12-30)

### Fixed

- **Labels for late payments are red**: `past_due`, `overdue`, `unpaid`, `expired`, `rejected` and `churned`
  used to get a color drawn from their text, which could be green.
- **An objective no longer runs out of a narrow card**: the target (`/ 350 000 $`) goes under the value when
  both do not fit on one line.
- **No more deprecation warning at install**: the CSV export no longer depends on `json2csv`, which is
  not maintained. The exported file is the same.

## 0.4.0 (2026-12-29)

### Behaviour changes

- **A filter on a value an enum does not have is refused** (Sequelize): `status is "nope"` answers
  `"nope" is not a value of the field "status" (paid, open, …)` instead of an empty list. PostgreSQL
  used to fail the whole query with its own error. Filters on a value the field has, or on no value,
  are not affected, and neither is Mongoose.
- **PostgreSQL arrays are shown as lists** (Sequelize `ARRAY`): labels for an array of texts, a JSON
  editor for the others. They used to be shown as plain text.

### Added

- **Without models, straight from your database.** `backdesk({ database: process.env.DATABASE_URL })`
  reads the tables of a PostgreSQL, MySQL, MariaDB or SQLite database at boot: columns, types, enums,
  primary keys and foreign keys. For apps written with Prisma, Drizzle, TypeORM, Kysely or plain SQL,
  which have no Mongoose or Sequelize model to pass. It needs `sequelize` and the driver of the
  database (`npm install backdesk sequelize pg`), but no model to write.
  - `database` can be `{ url, tables, exclude, tableOptions, options }`: which tables to show, and
    per table a slug, actions, segments and rights.
  - Writes go to the database, not through the ORM of your app: its validations and hooks do not run,
    the constraints of the database do. `createdAt` / `updatedAt` are set at each write, and a text or
    UUID primary key without a default in the database (Prisma's `@default(cuid())`) gets a random
    UUID.
  - Tables without a primary key, tables of migration tools, binary columns and schemas other than
    the default one are left out. MongoDB still needs Mongoose models.
- **`backdesk.web(options)`**: the same panel as a fetch handler, `async (Request) => Response`, for
  Next.js route handlers, Hono and other frameworks that are not Express. Same options, plus
  `basePath` and `trustProxy`. Node.js runtime only.
- **`npx backdesk start`**: the panel as a server of its own, for a back end in another language. The
  options go in a `backdesk.config.js` file, or in three environment variables (`DATABASE_URL`,
  `BACKDESK_ADMIN_EMAIL`, `BACKDESK_ADMIN_PASSWORD`).
- **TypeScript types** are shipped with the package: `import type { Options } from 'backdesk'`.

## 0.3.0 (2026-12-29)

### Behaviour changes

- **Dates written by the ORM are read-only.** `createdAt`, `updatedAt` and `deletedAt` of the
  `timestamps` of a Sequelize model or a Mongoose schema are shown and no longer edited nor asked for
  when creating a record. To edit one again: `modelSettings: { <model>: { fields: [{ name: 'createdAt', access: 'write' }] } }`.
  A date column you declared yourself is not affected.
- **A week runs from Monday to Sunday** in the filters ("was in previous week" used to run from Sunday
  to Saturday).
- **A day on a date and time field is the whole day.** "is 5 Dec" used to compare with midnight exactly
  and found almost nothing; "is before" stops when the day starts and "is after" starts when it ends.
- **20 failed sign-ins on one email lock it from every IP address** for 15 minutes, on top of the 5
  failures per email and IP. Changing address no longer gives more tries.
- **`moment` is replaced by `dayjs`.** Nothing changes for your app unless it relied on Backdesk to
  install `moment`.

### Added

- **Ten languages.** The interface exists in English, Chinese, Hindi, Spanish, French, Arabic, Bengali,
  Portuguese, Russian and Urdu, right-to-left for Arabic and Urdu. Each user picks theirs in their
  account; the new `locale` option sets the default of the team, and the browser decides otherwise.
  The sign-in code email follows the language of the account. Only the interface is translated: the
  names of your models, fields and actions are shown as you wrote them.
- **Filters**
  - They are written in the URL: a filtered list can be reloaded, bookmarked and shared.
  - The filters in use are shown as chips under the toolbar, each removable on its own.
  - New operators: `is_one_of` (several values), `is_between` (two bounds, with a range calendar and
    an optional time for dates), `is_in_last_7_days`, `is_in_last_30_days`, `is_in_current_week`,
    `is_in_current_month`, `is_in_current_year`. The AI agents can use them too.
- **Search through references.** Searching "Müller" in the tickets finds the tickets of the requester
  Lucía Müller: a search also matches the name a list shows for a referenced record.
- **Records in the command palette.** ⌘K, a name, Enter: the record opens.
- **Export of a whole list.** A button exports everything the search, the filters and the segment
  match (10,000 records at most), not only the rows that are ticked.
- **Display types `tags` and `text`.** `tags` shows and edits a list of texts as labels, also when it
  is kept in a JSON column; `text` edits a long text in a box of several lines. A `TEXT` column of
  Sequelize gets that box without any setting.

### Fixed

- **An action asked by an AI agent could run twice** when two people approved it at the same moment.
  The decision of a request is now taken once; the second answer is `409 already_decided`.
- A JSON column (Sequelize `JSON` / `JSONB`) and a time column had no editor: "Unmanaged field".
- A filter on a date-only field was shifted by one day for a user east of UTC.
- A record page opened with an unknown tab in its address was empty.

### Security

- Behind a reverse proxy that Express does not trust, every visitor has the address of the proxy: the
  limit of failed sign-ins is shared by everyone, `authorizedIps` cannot work and the session cookie
  is not marked `Secure`. Backdesk now says so in the console, with the line to add
  (`app.set('trust proxy', 1)`).

## 0.2.0 (2026-12-29)

### Behaviour changes

- **Fields named like a secret are masked.** A text field whose name holds `password`, `token`, `hash`,
  `secret`, `salt` or `api key` is shown as `••••••••`: its value is no longer sent to the browser,
  exported, searched nor readable by an agent, and it cannot be edited from the panel. The fields are
  listed in the console at boot. To change one: `fields: [{ name: 'api_token', access: 'reveal' }]`.
- **Fields the model keeps out of its queries are hidden** (Mongoose `select: false`, the `attributes`
  of a Sequelize default scope). They used to be readable in the record page.

### Added

- **`access` per field** in `modelSettings`: `write`, `read`, `reveal`, `masked` or `hidden`.
- **Reveal.** A field declared `access: 'reveal'` can be read by an admin, one record at a time, after
  they type their password again (or a code sent by email). Each reveal is written in the audit trail.

## 0.1.x (2026-12-27 to 2026-12-29)

First public versions: the admin panel, the Mongoose and Sequelize connectors, dashboards declared in
code, users and roles, the activity feed, the MCP server for AI agents and the offline license.
