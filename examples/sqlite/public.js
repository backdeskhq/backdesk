// The public demo of Backdesk: the Orvana demo (server.js), open to anyone, without an account.
//
// Each visitor gets a sandbox: a private copy of the demo database, with its own admin panel mounted at
// /s/<id>/admin. Everything works there (edits, actions, approvals, agent keys, the MCP server) and nothing a visitor
// writes is seen by another one. A sandbox is deleted after an hour without a request.
//
//   node public.js          http://localhost:3050
//
// BACKDESK_LICENSE (a Pro key) turns on the AI agents: without it the demo runs on the free plan.
// DEMO_DIR: where the sandboxes are written (default: a folder of the temporary directory).
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const backdesk = require('backdesk');

const { createDatabase } = require('./models');
const { prepareDatabase } = require('./seed');
const getAdminModels = require('./admin');
const getDisplay = require('./display');

const PORT = parseInt(process.env.PORT, 10) || 3050;
const DIR = process.env.DEMO_DIR ? path.resolve(process.env.DEMO_DIR) : path.join(os.tmpdir(), 'backdesk-demo');
const TEMPLATE_PATH = path.join(DIR, 'template.sqlite');
const SITE_URL = 'https://backdesk.dev';

const MINUTE = 60 * 1000;
// A sandbox without a request for this long is deleted
const IDLE_TTL = 60 * MINUTE;
// Beyond this number of sandboxes, the one used the longest ago is deleted
const MAX_SANDBOXES = 150;
// A sandbox that grew past this size is deleted (the demo database weighs about 2.5 MB)
const MAX_SANDBOX_BYTES = 25 * 1024 * 1024;
// New sandboxes per address and per hour: beyond, the address gets its last one back
const MAX_CREATIONS_PER_HOUR = 12;
// Requests per address and per minute, over all its sandboxes
const MAX_REQUESTS_PER_MINUTE = 600;
// The demo data end "today": the template is built again once a day
const TEMPLATE_TTL = 24 * 60 * MINUTE;

const COOKIE = 'demo_sandbox';

// The team of Orvana. The visitor is an admin: every page is open, the settings too.
const VISITOR = { email: 'you@orvana.test', role: 'admin', firstname: 'Demo', lastname: 'Visitor' };
const TEAM = {
  ada: { email: 'ada@orvana.test', role: 'admin', firstname: 'Ada', lastname: 'Lindqvist' },
  max: { email: 'max@orvana.test', role: 'member', firstname: 'Max', lastname: 'Okafor' }
};

// Admin panel of one database. `whoIs` is the `auth` option: it says who makes the request.
const panel = (database, whoIs) => {
  const display = getDisplay(database);
  return backdesk({
    name: 'Orvana',
    models: getAdminModels(database.db),
    auth: whoIs,
    modelSettings: display.modelSettings,
    dashboards: display.dashboards
  });
};

// Template ----------------------------------------------------------------------------------------------------------
// The database every sandbox starts from: the demo data, plus a few hours of life of the team and of an AI agent
// (edits, a discussion, actions waiting for an approval). That history is made through the real API and the real
// MCP server of a panel started for the occasion, so it is exactly what a team and an agent would have produced.

const removeFile = async file => {
  await fs.promises.rm(file, { force: true });
  await fs.promises.rm(`${file}-journal`, { force: true });
};

const writeHistory = async (database, origin) => {
  const { db, Sequelize } = database;
  const { Op } = Sequelize;
  const base = `${origin}/admin`;

  const call = async (who, method, url, body) => {
    const response = await fetch(`${base}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Demo-As': who },
      body: body ? JSON.stringify(body) : undefined
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(`${method} ${url}: ${response.status} ${JSON.stringify(json)}`);
    }
    return json;
  };

  // A few records worth a story
  const invoice = await db.invoices.findOne({ where: { status: 'paid' }, order: [['issued_on', 'DESC'], ['total', 'DESC']] });
  const duplicate = await db.invoices.findOne({
    where: { status: 'paid', company_id: invoice.company_id, id: { [Op.ne]: invoice.id } },
    order: [['issued_on', 'DESC']]
  });
  const trial = await db.companies.findOne({ where: { status: 'trialing' }, order: [['trial_ends_on', 'ASC']] });
  const enterprise = await db.companies.findOne({ where: { plan: 'enterprise', status: 'active' }, order: [['mrr', 'DESC']] });
  const urgent = await db.tickets.findOne({ where: { priority: 'urgent', status: 'open' }, order: [['created_at', 'DESC']] });
  const billing = await db.tickets.findOne({ where: { category: 'billing', status: { [Op.ne]: 'solved' } }, order: [['created_at', 'DESC']] });
  const stale = await db.tickets.findAll({ where: { status: 'pending' }, order: [['created_at', 'ASC']], limit: 3 });
  const pastDue = await db.invoices.findAll({ where: { status: 'past_due' }, order: [['total', 'DESC']], limit: 3 });

  // The team at work
  await call('ada', 'PUT', `/api/models/companies/${enterprise.id}`, { data: { seats: enterprise.seats + 25 } });
  await call('max', 'POST', '/api/models/tickets/actions/resolve', { item_ids: stale.slice(0, 2).map(ticket => String(ticket.id)) });
  await call('ada', 'POST', '/api/models/invoices/actions/send_reminder', { item_ids: pastDue.map(item => String(item.id)) });
  if (urgent) {
    await call('max', 'POST', '/api/app/feed', {
      type: 'thread',
      model_slug: 'tickets',
      item_ids: [String(urgent.id)],
      thread_content: 'Second urgent ticket from this customer this month. I am on it, can someone check their invoices?'
    });
  }
  await call('ada', 'POST', '/api/app/feed', {
    type: 'thread',
    model_slug: 'companies',
    item_ids: [String(enterprise.id)],
    thread_content: 'They just added 25 seats. Renewal call is next week: let us keep an eye on their tickets until then.'
  });

  // Without a Pro license the panel has no agents: the demo then stops at the work of the team
  const bootstrap = await call('ada', 'GET', '/api/app/bootstrap');
  if (!bootstrap.license || !bootstrap.license.features || !bootstrap.license.features.agents) {
    return { agents: false };
  }

  // An agent key, then what an agent connected to the MCP server does with it
  const { token } = await call('ada', 'POST', '/api/app/agents', {
    agent: { name: 'Claude (support assistant)', models: ['*'], can_write: true, can_query: false, expires_in_days: null }
  });

  let rpcId = 0;
  const tool = async (name, args) => {
    rpcId += 1;
    const response = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: rpcId, method: 'tools/call', params: { name, arguments: args } })
    });
    const json = await response.json();
    if (!response.ok || json.error || (json.result && json.result.isError)) {
      throw new Error(`MCP ${name}: ${JSON.stringify(json).slice(0, 500)}`);
    }
    // The answer of a tool is a JSON text
    try {
      return JSON.parse(json.result.content[0].text);
    }
    catch(e) {
      return {};
    }
  };

  await tool('list_models', {});
  await tool('describe_model', { model: 'invoices' });
  await tool('query_records', { model: 'tickets', segment: 'urgent', rows: 10 });
  await tool('aggregate', { model: 'invoices', operation: 'sum', field: 'total', group_by: 'status' });
  if (billing) {
    await tool('get_record', { model: 'tickets', id: String(billing.id) });
  }
  await tool('query_records', {
    model: 'invoices',
    filters: { operator: 'and', list: [{ field: 'company_id', operator: 'is', value: invoice.company_id }] },
    rows: 20
  });

  // Actions are proposed: they wait for a person. Ada approved the first one.
  if (stale[2]) {
    const proposed = await tool('run_action', { model: 'tickets', action_code: 'resolve', item_ids: [String(stale[2].id)] });
    if (proposed.request_id) {
      await call('ada', 'POST', `/api/models/tickets/agent_requests/${proposed.request_id}/approve`, {});
    }
  }
  if (duplicate) {
    await tool('run_action', { model: 'invoices', action_code: 'refund', item_ids: [String(duplicate.id)], data: { reason: 'duplicate' } });
  }
  if (trial) {
    await tool('run_action', { model: 'companies', action_code: 'extend_trial', item_ids: [String(trial.id)], data: { days: 14 } });
  }
  if (billing) {
    await tool('run_action', { model: 'tickets', action_code: 'escalate', item_ids: [String(billing.id)] });
  }

  return { agents: true };
};

let template = null;

const buildTemplate = async () => {
  await fs.promises.mkdir(DIR, { recursive: true });
  const file = path.join(DIR, `template-${crypto.randomBytes(4).toString('hex')}.sqlite`);
  const database = createDatabase(file);
  await prepareDatabase(database);

  // A panel on the template, reachable from this process only, where the header X-Demo-As says who is asking
  const app = express();
  app.use('/admin', panel(database, async req => TEAM[req.get('X-Demo-As')] || null));
  const server = await new Promise(resolve => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });

  let result;
  try {
    result = await writeHistory(database, `http://127.0.0.1:${server.address().port}`);
  }
  finally {
    await new Promise(resolve => server.close(resolve));
    await database.sequelize.close();
  }

  await fs.promises.rename(file, TEMPLATE_PATH);
  template = { builtAt: Date.now(), agents: result.agents };
  return template;
};

let building = null;

// The template of the day. While it is built again, the previous one keeps serving.
const getTemplate = async () => {
  if (template && Date.now() - template.builtAt < TEMPLATE_TTL) {
    return template;
  }
  if (!building) {
    building = buildTemplate().finally(() => {
      building = null;
    });
  }
  if (template) {
    building.catch(err => console.error('The demo template could not be built again:', err.message));
    return template;
  }
  return building;
};

// Sandboxes ---------------------------------------------------------------------------------------------------------

// id -> { id, file, database, router, usedAt }
const sandboxes = new Map();

const removeSandbox = async sandbox => {
  sandboxes.delete(sandbox.id);
  try {
    await sandbox.database.sequelize.close();
  }
  catch(e) {
    // Already closed
  }
  await removeFile(sandbox.file);
};

const createSandbox = async () => {
  await getTemplate();

  while (sandboxes.size >= MAX_SANDBOXES) {
    const oldest = [...sandboxes.values()].sort((a, b) => a.usedAt - b.usedAt)[0];
    await removeSandbox(oldest);
  }

  const id = crypto.randomBytes(9).toString('base64url');
  const file = path.join(DIR, `sandbox-${id}.sqlite`);
  await fs.promises.copyFile(TEMPLATE_PATH, file);

  const database = createDatabase(file);
  const sandbox = { id, file, database, router: panel(database, async () => VISITOR), usedAt: Date.now() };
  sandboxes.set(id, sandbox);
  return sandbox;
};

const sweep = async () => {
  const now = Date.now();
  for (const sandbox of [...sandboxes.values()]) {
    let tooBig = false;
    try {
      tooBig = (await fs.promises.stat(sandbox.file)).size > MAX_SANDBOX_BYTES;
    }
    catch(e) {
      tooBig = true;
    }
    if (tooBig || now - sandbox.usedAt > IDLE_TTL) {
      await removeSandbox(sandbox);
    }
  }
};

// Sandboxes of a previous run
const cleanDirectory = async () => {
  await fs.promises.mkdir(DIR, { recursive: true });
  for (const name of await fs.promises.readdir(DIR)) {
    if (/^(sandbox|template)-.*\.sqlite(-journal)?$/.test(name)) {
      await fs.promises.rm(path.join(DIR, name), { force: true });
    }
  }
};

// Limits per address ------------------------------------------------------------------------------------------------

// The demo runs behind Cloudflare: the address of the visitor is in CF-Connecting-IP
const addressOf = req => req.get('CF-Connecting-IP') || req.ip || 'unknown';

// address -> { requests, minute, creations: [timestamps], last: sandbox id }
const visitors = new Map();

const visitorOf = req => {
  const address = addressOf(req);
  if (!visitors.has(address)) {
    visitors.set(address, { requests: 0, minute: 0, creations: [], last: null });
  }
  return visitors.get(address);
};

const rateLimit = (req, res, next) => {
  const visitor = visitorOf(req);
  const minute = Math.floor(Date.now() / MINUTE);
  if (visitor.minute !== minute) {
    visitor.minute = minute;
    visitor.requests = 0;
  }
  visitor.requests += 1;
  if (visitor.requests > MAX_REQUESTS_PER_MINUTE) {
    return res.status(429).json({ code: 'too_many_requests', message: 'Too many requests: wait a minute' });
  }
  next();
};

// The sandbox of a new visit: the one of the cookie when it is still there, else a new one
const sandboxOfCookie = req => {
  const fromCookie = (req.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{6,20})`));
  return fromCookie && sandboxes.has(fromCookie[1]) ? sandboxes.get(fromCookie[1]) : null;
};

const sandboxFor = async (req, fresh) => {
  const known = fresh ? null : sandboxOfCookie(req);
  if (known) {
    return known;
  }

  const visitor = visitorOf(req);
  const hourAgo = Date.now() - 60 * MINUTE;
  visitor.creations = visitor.creations.filter(time => time > hourAgo);
  if (visitor.creations.length >= MAX_CREATIONS_PER_HOUR && visitor.last && sandboxes.has(visitor.last)) {
    return sandboxes.get(visitor.last);
  }

  const sandbox = await createSandbox();
  visitor.creations.push(Date.now());
  visitor.last = sandbox.id;
  return sandbox;
};

// App ---------------------------------------------------------------------------------------------------------------

const bar = fs.readFileSync(path.join(__dirname, 'public-bar.js'), 'utf8');

const start = async () => {
  await cleanDirectory();
  const built = await getTemplate();
  if (!built.agents) {
    console.log('No Pro license (BACKDESK_LICENSE): the demo runs without the AI agents');
  }

  const app = express();
  app.disable('x-powered-by');
  // Behind the proxy of the host: https is read from X-Forwarded-Proto
  app.set('trust proxy', 1);

  app.get('/health', (req, res) => {
    res.json({ ok: true, sandboxes: sandboxes.size });
  });

  // Nothing of the demo belongs in a search engine
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send('User-agent: *\nDisallow: /\n');
  });
  app.use((req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.use(rateLimit);

  // The waiting page has no icon of its own
  app.get('/favicon.ico', (req, res) => {
    res.status(204).end();
  });

  // The note shown over the panel (public-bar.js)
  app.get('/demo-bar.js', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/javascript').send(bar);
  });

  // Opening a sandbox takes two steps: the address answers with a small waiting page, and the script of that page
  // asks for the sandbox. Scanners fetch every address they find, most often under the name of a browser, but they
  // do not run scripts: they get a page of a few bytes, not a copy of the database.
  const sandboxUrl = sandbox => `/s/${sandbox.id}/admin/dashboard/revenue`;

  const waitingPage = fresh => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Backdesk live demo</title>
<style>
  html { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #15151a; color: #b9b9c6; font: 15px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { text-align: center; padding: 24px; }
  h1 { margin: 0 0 6px; font-size: 17px; font-weight: 600; color: #fff; }
  a { color: #9aa7ff; }
</style>
</head>
<body>
<main>
  <h1>Opening your demo…</h1>
  <p id="note">A private copy of the data is being prepared.</p>
  <noscript><p>The demo needs JavaScript: it is a web app. <a href="${SITE_URL}">Back to the website</a></p></noscript>
</main>
<script>
  fetch('/open${fresh ? '?fresh=1' : ''}', { method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then(function (response) {
      if (!response.ok) {
        throw new Error('refused');
      }
      return response.json();
    })
    .then(function (answer) {
      window.location.replace(answer.url);
    })
    .catch(function () {
      document.getElementById('note').textContent = 'The demo could not be opened. Load this page again in a minute.';
    });
</script>
</body>
</html>
`;

  const sendWaitingPage = (req, res, fresh) => {
    if (!String(req.get('Accept') || '').includes('text/html')) {
      return res.type('text/plain').send('Backdesk live demo: open this address in a browser.\n');
    }
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/html').send(waitingPage(fresh));
  };

  app.get('/', (req, res) => {
    // A visitor who comes back goes straight to their sandbox
    const known = sandboxOfCookie(req);
    if (known) {
      return res.redirect(sandboxUrl(known));
    }
    sendWaitingPage(req, res, false);
  });

  // A fresh sandbox, whatever the cookie says
  app.get('/new', (req, res) => {
    sendWaitingPage(req, res, true);
  });

  const open = async (req, res) => {
    // Sent by the script of the waiting page only: a form or a link of another site cannot add this header
    if (req.get('X-Requested-With') !== 'XMLHttpRequest') {
      return res.status(400).json({ code: 'invalid_request', message: 'Open the demo from its page' });
    }
    const before = sandboxes.size;
    const sandbox = await sandboxFor(req, req.query.fresh === '1');
    if (sandboxes.size > before) {
      console.log(`Sandbox ${sandbox.id} opened (${sandboxes.size} alive) for ${addressOf(req)}, ${String(req.get('User-Agent') || 'no user agent').slice(0, 120)}`);
    }
    const secure = req.secure ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${COOKIE}=${sandbox.id}; Path=/; Max-Age=${Math.floor(IDLE_TTL / 1000)}; HttpOnly; SameSite=Lax${secure}`);
    // The first page: a dashboard says more than a list
    res.json({ url: sandboxUrl(sandbox) });
  };

  app.post('/open', (req, res, next) => {
    open(req, res).catch(next);
  });

  app.use('/s/:id/admin', (req, res, next) => {
    const sandbox = sandboxes.get(req.params.id);
    if (!sandbox) {
      // A sandbox that expired: a page gets a new one, a call of the API is told so
      if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/mcp') && !req.path.startsWith('/assets')) {
        return res.redirect('/');
      }
      return res.status(410).json({ code: 'sandbox_expired', message: 'This demo sandbox expired: open the demo again' });
    }
    sandbox.usedAt = Date.now();
    next();
  });

  // Free queries of agents (`sql_query`) have no time limit on SQLite: anyone could keep the server busy with one
  // query. They are the one thing the public demo turns off.
  app.post('/s/:id/admin/api/app/agents', express.json({ limit: '100kb' }), (req, res, next) => {
    if (req.body && req.body.agent && req.body.agent.can_query === true) {
      return res.status(400).json({ code: 'invalid_request', message: 'Free queries are turned off in the public demo. Every other agent tool works.' });
    }
    next();
  });

  // The page of the panel, with the note of the demo added at its end. The script comes from this server, which the
  // content security policy of the panel allows.
  app.use('/s/:id/admin', (req, res, next) => {
    const { id } = req.params;
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/mcp') && !req.path.startsWith('/assets')) {
      const send = res.send.bind(res);
      res.send = body => {
        const type = String(res.getHeader('Content-Type') || '');
        if (typeof body === 'string' && type.includes('text/html') && body.includes('</body>')) {
          const agents = template && template.agents ? 'on' : 'off';
          const tag = `<script src="/demo-bar.js" data-mount="/s/${id}/admin" data-site="${SITE_URL}" data-agents="${agents}" defer></script>`;
          return send(body.replace('</body>', () => `${tag}</body>`));
        }
        return send(body);
      };
    }
    sandboxes.get(id).router(req, res, next);
  });

  app.use((req, res) => {
    res.status(404).type('text/plain').send('Not found');
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).type('text/plain').send('The demo could not start. Try again in a minute.');
  });

  setInterval(() => {
    sweep().catch(err => console.error('Sweep failed:', err.message));
    // Addresses that were not seen for an hour
    const minute = Math.floor(Date.now() / MINUTE);
    for (const [address, visitor] of visitors) {
      if (minute - visitor.minute > 60) {
        visitors.delete(address);
      }
    }
  }, MINUTE).unref();

  app.listen(PORT, () => {
    console.log(`Public demo listening on http://localhost:${PORT} (sandboxes in ${DIR})`);
  });
};

start().catch(err => {
  console.error(err);
  process.exit(1);
});
