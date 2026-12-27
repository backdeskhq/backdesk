# backdesk-ui — development notes

React 18 + Vite + Tailwind 3 app (ex `adminmate-app`). It builds into `packages/backdesk/ui`, which the
`backdesk` npm package serves. The contract it is coded against is `docs/ARCHITECTURE.md`.

## Run

From the repo root (npm workspace):

```sh
npm install

# 1. A host app that mounts the package, on port 3050 (the UI dev server proxies the API to it)
PORT=3050 npm run example:sqlite

# 2. The UI, with hot reload
npm run dev --workspace packages/ui        # http://localhost:5173/admin/

npm run build --workspace packages/ui      # writes packages/backdesk/ui (index.html + assets/)
npm run lint --workspace packages/ui
```

- Dev: Vite serves the app under `/admin/` and proxies `/admin/api` and `/admin/mcp` to `http://localhost:3050`.
  The host app must therefore mount the package on `/admin`. Same origin for the browser, so the session cookie
  (path `/admin`) works as in production.
- `BACKDESK_UI_PORT=5174` changes the dev port (5173 is `strictPort`), `BACKDESK_DEV_SERVER=http://localhost:4000`
  changes the proxy target.
- Production: the server injects `window.__BACKDESK__ = { base, api }` in `index.html` and rewrites `./assets/`
  with the mount path. Without it (dev) the app falls back to `base = /admin`, `api = /admin/api`
  (`src/helpers/runtime.js`).
- `/_ui` (dev only, not in the build): living reference of the design system.

## Where things are

| Path | What |
| --- | --- |
| `src/brand/` | Everything about the product brand: name, URLs (placeholder domain), storage prefix, logo mark |
| `src/helpers/runtime.js` | Mount path (`basePath`), API root (`apiBase`), `appHref()` for links outside the router |
| `src/helpers/api.js` | The only HTTP client (axios): cookie session, `X-Requested-With`, 401 → login, 402 → upgrade dialog |
| `src/App.jsx` | `GET /auth/status`, then the routes: not configured / login / the app |
| `src/shell/AppShell.jsx` | `GET /app/bootstrap`, feeds `src/helpers/cache.js` and `useShell()`, sidebar + pages |
| `src/auth/` | Login: password, or a code sent by email |
| `src/settings/` | General (name and logo, read-only: `name` and `logo` options), Users and Roles (read-only: `users` / `auth` and `roles` options), AI agents, License |
| `src/account/` | `/account`: the profile (name, photo) |
| `src/license/` | Pro features, upgrade dialog (402), upgrade notice of the gated pages, license key form |
| `src/data`, `src/dashboard`, `src/collab` | Data, dashboards, collaboration screens (kept from the legacy app). The dashboards, the overview of a model and how the models are displayed are read only: they are declared in the code of the server (`dashboards` and `modelSettings` options), there is no editor |

Caches fed by the bootstrap (`cacheHelper.get(…)`): `user`, `app`, `role`, `role_name`, `perm_ui`, `models`
(already filtered by `perm_ui.visible_models`), `features`, `external_auth` (from the status),
`teammates` / `teammates_without_current` (from `GET /app/users`, for the @mentions). Reactive copies in
`useShell()`: `app`, `user`, `license`.

## API calls made by the UI

All paths are relative to the API root (`<mount>/api`). Every request carries `X-Requested-With: XMLHttpRequest`
and `Content-Type: application/json`, with the session cookie. Query strings are built by
`src/helpers/query-params.js` (arrays as `key[]=v`, objects as JSON) unless noted.
"Legacy" = the UI code that reads the answer was not changed: the fields listed are the ones it touches.

### Auth

| Method | Path | Where | Request | Response fields used |
| --- | --- | --- | --- | --- |
| GET | `/auth/status` | `src/App.jsx` | — | `configured`, `authenticated`, `external_auth`, `methods.password`, `methods.email_code`, `license_required`, `app.name`, `app.thumbnail`. On error: `code === 'not_authorized_ip'` shows the IP screen, anything else "unable to reach the server" |
| POST | `/auth/login` | `src/auth/LoginPage.jsx` | `{ email, password }` or `{ email, code }` | none (cookie set, then full reload on `?next=`); error `message` |
| POST | `/auth/code` | `src/auth/LoginPage.jsx` | `{ email }` — only offered when `status.methods.email_code` is true | none (always 200, then the code step) |
| POST | `/auth/logout` | `src/auth/session.js` | — | none (then full reload on `/login`) |

### App

| Method | Path | Where | Request | Response fields used |
| --- | --- | --- | --- | --- |
| GET | `/app/bootstrap` | `src/shell/AppShell.jsx` | — | `user { _id, email, firstname, lastname, thumbnail }`, `app { name, thumbnail, database, package { name, version } }`, `role`, `role_name`, `perm_ui { visible_sections, visible_models, configurable_models, visible_settings_sections }`, `models[]` (legacy `ui_config` objects, see below), `charts[] { code, label }`, `features { charts, agents, mcp, agent_store }`, `license` (see License). 401 → login; `code === 'not_authorized_ip'` → IP screen |
| PUT | `/app/account` | `src/account/AccountPage.jsx` | `{ firstname, lastname, thumbnail }` | none |
| GET | `/app/users` | `src/shell/AppShell.jsx` (mentions), `src/settings/UsersSettings.jsx` | — | `users[] { _id, email, firstname, lastname, thumbnail, role, role_name, methods { password, email_code }, is_active, over_limit }`, `count`, `limit` (`null` = unlimited), `managed_by` (`config` \| `auth`). Mentions only need `_id`, `firstname`, `lastname`, `is_active` |
| GET | `/app/roles` | `src/settings/RolesSettings.jsx` | — | `roles[] { key, name, sections[], models[] { slug, can_create, can_update[], can_delete, can_use_actions[], can_use_segments[] }, dashboard_default, dashboards, members[] { _id, firstname, lastname, email, thumbnail } }` |
| GET | `/app/license` | `src/settings/LicenseSettings.jsx` | — | `plan`, `valid`, `reason`, `email`, `projects`, `features { roles, agents }` |
| PUT | `/app/license` | `src/license/LicenseKeyForm.jsx` | `{ key }` | the license object; error 400 `code === 'invalid_license'`, `reason`, `message` |
| DELETE | `/app/license` | `src/settings/LicenseSettings.jsx` | — | the license object |
| GET | `/app/agents` | `src/settings/AgentsSettings.jsx` | — | `agents[] { _id, name, models[], can_write, expires_at, last_used_at, created_by { firstname, lastname }, created_date }`, `mcp_url` (absolute, or a path starting with `/`) |
| POST | `/app/agents` | `src/settings/AgentKeyModals.jsx` | `{ agent: { name, models: ['*'] \| [slug], can_write, expires_in_days: 30 \| 90 \| 365 \| null } }` | `agent.name`, `token` |
| DELETE | `/app/agents/:id` | `src/settings/AgentsSettings.jsx` | — | none |

### Dashboards, grid, feed (legacy shapes, dashboards and grid read only)

| Method | Path | Where | Request | Response fields used |
| --- | --- | --- | --- | --- |
| GET | `/app/dashboards` | `src/shell/useShell.js` | — | `dashboards[] { _id, name, slug, order }` |
| GET | `/app/dashboards/:id_or_slug` | `src/dashboard/DashboardPage.jsx` (slug) | — | `dashboard { _id, name, slug }` |
| GET | `/app/grid/:section/:section_id` | `src/dashboard/Grid.jsx` (`dashboard/<dashboard _id>` or `model_overview/<model slug>`) | — | `blocks[] { _id, type, parent_id, x, y, w, h, data }` (`wrapper` blocks hold `field` blocks through `parent_id`) |
| POST | `/app/blocks/:id/query` | `src/dashboard/Chart.jsx` | `{ timeframe?, record_id? }` (`record_id`: the record of an overview page) | `chart { data, config? }`; error `message` |
| GET | `/app/feed?…` | `src/helpers/activity.js` `getActivities` (FeedState) | query built as raw `key=value` pairs: `section`, `page`, and `model_slug` + `item_id` for the activity of an item | `activities[]` (legacy feed items) |
| GET | `/app/feed_updates` | `src/shell/useShell.js` | — | `count { updates, all, data, discussions, mentions }` |
| POST | `/app/mark_activity_as_read` | `src/helpers/activity.js` | `{ activity_id }` | none |
| POST | `/app/feed` | `src/helpers/activity.js` `postActivity` — discussions only (`src/data/ItemActivity.jsx`, collaboration composer) | `{ type: 'thread', thread_content, model_slug?, item_ids?, mentioned_users }` | none (the feed is reloaded) |
| PUT | `/app/feed/:activity_id` | `src/helpers/activity.js` `putActivity` (`src/collab/FeedState.js`) | `{ data: { type: 'comment', comment, mentioned_users } }`, `{ data: { type: 'delete-comment', comment_id } }`, and the reaction / other updates of FeedState (`{ data: { type: <action>, … } }`) | `comment` (the created comment) for `type: 'comment'` |
| DELETE | `/app/feed/:activity_id` | `src/helpers/activity.js` | — | none |

The `AM-Ref-Fields` header the UI still sends is ignored by the server, which reads the reference fields from
the model settings.

The name and the logo of the app come from the bootstrap (`app.name`, `app.thumbnail`): `GET /app/settings` is
not called anymore.

The UI no longer posts a feed entry after a create / update / delete / action (the server writes the audit trail).

### Data (legacy core shapes)

| Method | Path | Where | Request | Response fields used |
| --- | --- | --- | --- | --- |
| GET | `/models/:model` | `src/helpers/models.js` `getModelData` | query `page`, `rows`, `order[0][0]`, `order[0][1]`, `search`, `segment` (JSON `{ type: 'code', data }`), `filters` (JSON); headers `AM-Model-Fields`, `AM-Ref-Fields`, `AM-Inline-Actions` | `data[]`, `count`, `pagination` |
| GET | `/models/:model/:id` | `getModelItemData` | headers `AM-Model-Fields`, `AM-Ref-Fields` | `data` |
| POST | `/models/:model/create` | `saveModelEntry` | `{ data }` | `data.id` |
| PUT | `/models/:model/:id` | `updateModelEntry` | `{ data }` | `data` |
| DELETE | `/models/:model` | `deleteModelItems` | body `{ ids }` | none |
| GET | `/models/:model/actions` | `getModelActions` | query `ids[]`, `target` | `list[]` |
| POST | `/models/:model/actions/:code` | `executeAction` | `{ item_ids, data }` | `message`, `action` (`download` \| `open_tab`), `data`, `filename`, `link`, `reload`; error `form` (asks fields), `message`, `code` |
| POST | `/models/:model/export_csv` | `exportItemsCSV` | `{ data: { ids } }` | `data`, `filename` |
| GET | `/models/:model/autocomplete` | `getAutocomplete` | query `s`; header `AM-Ref-Fields` | `data[] { value, label }` |
| GET | `/models/:model/refs` | `getModelRefs` | query `ids[]`; header `AM-Ref-Fields` | `data[] { value, label }` |
| GET | `/agent_requests` | `src/settings/AgentsSettings.jsx` | query `status=pending`, `limit=50` | `list[] { _id, model, action_code, action_label, item_ids[], data, agent { name }, created_at \| created_date, status }` |
| GET | `/agent_logs` | `src/settings/AgentsSettings.jsx` | query `limit=100` | `list[] { _id, created_at \| created_date, agent { name }, tool, params, model, success, error, duration_ms }` |
| POST | `/models/:model/agent_requests/:id/approve` | `src/settings/AgentsSettings.jsx` | `{}` | `request { status, error }` (optional) |
| POST | `/models/:model/agent_requests/:id/reject` | `src/settings/AgentsSettings.jsx` | `{ reason }` | none |

Fields of a bootstrap `models[]` item read by the UI: `slug`, `realname`, `singular_name`, `plural_name`,
`properties[] { path, type, enum, ref, refPath, … }`, `relationships`, `actions[] { code, label, is_inline, … }`,
`segments[] { code, label }`, `reference_fields`, `list_view_fields`, `item_view_fields`, `fields[] { name,
display_name, … }`, `have_overview`, `idField`, `primaryKeys`, `perm_ui { can_create, can_update, can_delete,
can_use_actions, … }`.

## Error conventions the UI relies on

- `401 { code: 'not_authenticated' }` on anything but `/auth/*` → redirect to `/login?next=<path>`.
- `402 { code: 'license_required', feature }` → upgrade dialog (`src/license/UpgradeDialog.jsx`).
- `403 { code: 'not_authorized_ip' }` on status or bootstrap → "access not allowed from here".
- Any other error: `message` is shown as is.
