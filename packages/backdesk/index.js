// Backdesk: a self-hosted admin panel mounted in the host Express app.
//
//   const backdesk = require('backdesk');
//   app.use('/admin', backdesk({ models: [User, Order] }));          // through the models of the host
//   app.use('/admin', backdesk({ database: 'postgres://…' }));       // or straight from the database
//
// Everything Backdesk owns is stored in the host database (`_backdesk`).
const path = require('path');
const express = require('express');

const brand = require('./src/brand');
const storeLib = require('./src/store');
const license = require('./src/license');
const locales = require('./src/locales');
const authConfig = require('./src/auth/config');
const passwords = require('./src/auth/passwords');
const { slugify, asyncHandler, isImageSource } = require('./src/utils');

const isMongooseModel = value => {
  return !!value && (typeof value === 'function' || typeof value === 'object') && !!value.schema && !!value.db && typeof value.modelName === 'string';
};

const isSequelizeModel = value => {
  return !!value && (typeof value === 'function' || typeof value === 'object') && !!value.sequelize && typeof value.getTableName === 'function';
};

const isOrmModel = value => isMongooseModel(value) || isSequelizeModel(value);

const detectOrm = model => {
  if (isMongooseModel(model)) {
    return 'mongoose';
  }
  if (isSequelizeModel(model)) {
    return 'sequelize';
  }
  return null;
};

const SQL_DIALECTS = {
  postgres: 'postgresql',
  mysql: 'mysql',
  mariadb: 'mariadb',
  sqlite: 'sqlite',
  mssql: 'mssql'
};

const detectDatabase = (orm, model) => {
  if (orm === 'mongoose') {
    return 'mongodb';
  }
  const dialect = typeof model.sequelize.getDialect === 'function' ? model.sequelize.getDialect() : 'sql';
  return SQL_DIALECTS[dialect] || dialect;
};

const modelName = model => {
  if (isMongooseModel(model)) {
    return model.modelName;
  }
  return model.name || String(model.getTableName());
};

const initActions = actions => {
  if (!Array.isArray(actions)) {
    return [];
  }
  return actions
    .filter(action => !!action && typeof action.code === 'string')
    .map(action => ({
      ...action,
      // Actions proposed by AI agents need a human approval unless explicitly auto-approved
      approval: action.approval === 'none' ? 'none' : 'required'
    }));
};

// A raw ORM model, or the legacy Adminmate shape { model, slug, actions, segments, options }
const initModels = models => {
  if (!Array.isArray(models) || !models.length) {
    throw new Error(`${brand.name}: pass your Mongoose or Sequelize models in the "models" option (a non-empty array), or the URL of your SQL database in the "database" option`);
  }

  const normalized = models.map((entry, index) => {
    const config = isOrmModel(entry) ? { model: entry } : entry;
    if (!config || !isOrmModel(config.model)) {
      throw new Error(`${brand.name}: models[${index}] is not a Mongoose or Sequelize model`);
    }
    const options = config.options || {};
    const slug = typeof config.slug === 'string' && config.slug ? config.slug : slugify(modelName(config.model));
    if (!slug || !/^[A-Za-z0-9_-]{1,100}$/.test(slug)) {
      throw new Error(`${brand.name}: invalid slug "${slug}" for models[${index}] (letters, digits, "_" and "-" only)`);
    }
    return {
      slug,
      model: config.model,
      segments: Array.isArray(config.segments) ? config.segments.filter(segment => !!segment && typeof segment.code === 'string') : [],
      actions: initActions(config.actions),
      options: {
        canCreate: typeof options.canCreate === 'boolean' ? options.canCreate : true,
        canUpdate: typeof options.canUpdate === 'boolean' ? options.canUpdate : true,
        canDelete: typeof options.canDelete === 'boolean' ? options.canDelete : true
      }
    };
  });

  const orm = detectOrm(normalized[0].model);
  normalized.forEach((config, index) => {
    if (detectOrm(config.model) !== orm) {
      throw new Error(`${brand.name}: models[${index}] does not use the same ORM as models[0]`);
    }
    if (normalized.findIndex(other => other.slug === config.slug) !== index) {
      throw new Error(`${brand.name}: two models share the slug "${config.slug}", set a "slug" on one of them`);
    }
  });

  return { models: normalized, orm };
};

const loadConnector = (orm, conf) => {
  if (orm === 'mongoose') {
    return require('./src/connectors/mongoose')(conf);
  }
  // Loaded lazily: only when Sequelize models are passed
  let factory;
  try {
    factory = require('./src/connectors/sequelize');
  }
  catch(e) {
    throw new Error(`${brand.name}: the Sequelize connector could not be loaded (${e.message})`);
  }
  return factory(conf);
};

// The panel over a set of models: those of the host, or those read from the database (src/direct)
const build = (options = {}) => {
  const { models, orm } = initModels(options.models);
  const firstModel = models[0].model;
  // Who may sign in: the `users` option (static) or the `auth` function (custom), never both
  const access = authConfig.normalize(options, models);

  const conf = {
    models,
    orm,
    database: detectDatabase(orm, firstModel),
    // Name and logo of the admin panel: only set here
    name: typeof options.name === 'string' && options.name ? options.name.slice(0, 80) : 'Admin',
    logo: isImageSource(options.logo) ? options.logo : null,
    license: options.license || process.env[brand.licenseEnv] || null,
    mailer: typeof options.mailer === 'function' ? options.mailer : null,
    mode: access.mode,
    users: access.users,
    roles: access.roles,
    sso: access.sso,
    auth: access.auth,
    secret: typeof options.secret === 'string' ? options.secret : null,
    publicUrl: typeof options.publicUrl === 'string' && options.publicUrl ? options.publicUrl.replace(/\/+$/, '') : null,
    authorizedIps: Array.isArray(options.authorizedIps) && options.authorizedIps.length ? options.authorizedIps.map(String) : null,
    // Your own login (`auth` option): where to send a visitor who is not signed in, and where
    // "Log out" goes. "{url}" is replaced by the address of the page they wanted.
    loginUrl: null,
    logoutUrl: null,
    silent: options.silent === true,
    // Language of the interface for the users who chose none (src/locales.js). Without it, their browser decides.
    locale: locales.isLocale(options.locale) ? options.locale : null,
    // Filled below, once the connector can describe the models (src/app/declared.js)
    modelSettings: new Map(),
    dashboards: [],
    queries: new Map()
  };

  if (typeof options.defaults !== 'undefined') {
    console.warn(`${brand.logPrefix} The "defaults" option is gone: pass "modelSettings" and "dashboards" directly, they are now applied at every boot`);
  }
  ['loginUrl', 'logoutUrl'].forEach(name => {
    const value = options[name];
    if (typeof value === 'undefined' || value === null) {
      return;
    }
    // A path of the same site, or an https address (http for a local development server)
    const valid = typeof value === 'string' && value.length <= 2000 &&
      (/^\/(?![/\\])/.test(value) || /^https:\/\/[^\s]+$/i.test(value) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(value));
    if (!valid) {
      console.warn(`${brand.logPrefix} The "${name}" option must be a path ("/login") or an https URL, ignored`);
    }
    else if (conf.mode !== 'custom') {
      console.warn(`${brand.logPrefix} The "${name}" option only applies with the "auth" option, ignored`);
    }
    else {
      conf[name] = value;
    }
  });
  if (typeof options.locale !== 'undefined' && options.locale !== null && !conf.locale) {
    console.warn(`${brand.logPrefix} The "locale" option must be one of ${locales.LOCALES.map(locale => `'${locale}'`).join(', ')}, ignored`);
  }
  if (typeof options.logo !== 'undefined' && options.logo !== null && !conf.logo) {
    console.warn(`${brand.logPrefix} The "logo" option must be an https:// URL or a data:image/… URL of 100 KB at most, ignored`);
  }

  if (conf.secret !== null && conf.secret.length < 16) {
    throw new Error(`${brand.name}: the "secret" option must be at least 16 characters long`);
  }

  const log = (...args) => {
    if (!conf.silent) {
      console.log(...args);
    }
  };

  // Storage --------------------------------------------------------------------------

  let store;
  if (options.store) {
    // A full store (same interface), or a bare adapter
    store = typeof options.store.insertRow === 'function' ? storeLib.wrap(options.store) : options.store;
  }
  else {
    store = storeLib.create({ orm, model: firstModel });
  }

  // Services -------------------------------------------------------------------------

  const api = loadConnector(orm, conf);
  // Approval requests and agent logs live in the generic store, whatever the connector
  api.agentStore = require('./src/mcp/agent-store')(store);

  // How the models and the dashboards look: only in the code, the same in every environment.
  // Never throws: what is wrong is reported in the console and skipped.
  const declared = require('./src/app/declared');
  const warnConfig = message => console.warn(`${brand.logPrefix} ${message}`);
  // First, the access to the fields: from here on a hidden field is not described any more
  const closedByDefault = declared.readFieldAccess(conf, api, options.modelSettings, warnConfig);
  if (closedByDefault.length) {
    const [slug, ...path] = closedByDefault[0].field.split('.');
    log(`${brand.logPrefix} Fields whose value stays in the database: ${closedByDefault.map(entry => `${entry.field} (${entry.access})`).join(', ')}. ` +
      `To change one: modelSettings: { ${slug}: { fields: [{ name: '${path.join('.')}', access: 'reveal' }] } } ` +
      `('write', 'read', 'reveal', 'masked' or 'hidden')`);
  }
  conf.modelSettings = declared.readModelSettings(conf, api, options.modelSettings, warnConfig);
  conf.dashboards = declared.readDashboards(conf, options.dashboards, warnConfig);
  // The `query` functions of the charts, by block id
  conf.queries = declared.indexQueries(conf);
  if (typeof options.charts !== 'undefined') {
    warnConfig('The "charts" option is gone: write the query in the block itself, { type: \'number\', title, query: async () => … }');
  }

  const state = require('./src/state')({ conf, store });
  const auth = require('./src/auth')({ conf, store, state });
  const middleware = require('./src/auth/middleware')({ conf, auth, state });
  const audit = require('./src/data/audit')({ store });
  const actionsCtrl = require('./src/data/actions')(conf, api, audit);
  const agentAuth = require('./src/mcp/auth')({ store });
  const mcpTools = require('./src/mcp/tools')(conf, api, agentAuth, actionsCtrl, audit);
  const mcpServer = require('./src/mcp/server')(conf, agentAuth, mcpTools);

  const ctx = { conf, store, api, state, auth, middleware, audit, actionsCtrl, agentAuth };

  // Boot -----------------------------------------------------------------------------

  const printReady = async () => {
    if (conf.authorizedIps && !license.hasFeature(await state.getLicense(), 'ip_restriction')) {
      console.error(`${brand.logPrefix} ${license.gateBody('ip_restriction').message}. Until then every request is refused.`);
    }
    if (conf.mode === 'static') {
      log(`${brand.name} is ready${conf.publicUrl ? ` → ${conf.publicUrl}` : ''} (${conf.users.length} user${conf.users.length > 1 ? 's' : ''} from the "users" option)`);
    }
    else if (conf.mode === 'custom') {
      log(`${brand.name} is ready${conf.publicUrl ? ` → ${conf.publicUrl}` : ''} (users from the "auth" function)`);
    }
    else {
      log(`${brand.name} is mounted but nobody can sign in yet: add users: [{ email, role: 'admin', password }] or an "auth" function to its options`);
    }
  };

  const ready = Promise.resolve()
    .then(() => store.init())
    .then(() => state.getSecret())
    .then(() => auth.syncConfigUsers())
    .then(() => printReady())
    .then(() => true)
    .catch(e => {
      console.error(`${brand.logPrefix} Initialization failed:`, e && e.message);
      return false;
    });

  // Router ---------------------------------------------------------------------------

  const router = express.Router();

  // The mount path is never configured: it is read from the request
  let proxyChecked = false;
  router.use((req, res, next) => {
    req.bdMount = req.baseUrl || '';
    // Behind a reverse proxy that the Express app does not trust, `req.ip` is the address of the
    // proxy for everybody and `req.secure` is false: the limit of failed sign-ins is shared by all
    // the visitors, `authorizedIps` compares the wrong address and the session cookie is not
    // `Secure`. Said once, at the first request that shows it.
    if (!proxyChecked && req.headers['x-forwarded-for']) {
      proxyChecked = true;
      const trust = req.app && typeof req.app.get === 'function' ? req.app.get('trust proxy') : true;
      if (!trust) {
        // With backdesk.web() or `backdesk start` there is no Express app of the host: the setting is an option
        const fix = req.app && req.app.get('backdesk host') ? 'Add trustProxy: 1 to the options' : 'Add app.set(\'trust proxy\', 1) to your app';
        console.warn(`${brand.logPrefix} This app seems to run behind a proxy (X-Forwarded-For header) that is not trusted: every visitor is seen with the IP address of the proxy, so the limit of failed sign-ins is shared by everyone, "authorizedIps" cannot work and the session cookie is not marked Secure. ${fix} (or the value that matches your proxies: https://expressjs.com/en/guide/behind-proxies.html).`);
      }
    }
    next();
  });

  // API
  const apiRouter = express.Router();

  apiRouter.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  apiRouter.use(middleware.isAuthorizedIP);
  apiRouter.use(express.json({ limit: '1mb' }));
  apiRouter.use(middleware.csrf);
  apiRouter.use('/auth', require('./src/auth/routes')(ctx));
  apiRouter.use('/app', require('./src/app')(ctx));
  apiRouter.use(require('./src/data')(ctx));

  // Unknown API routes answer JSON, never the UI
  apiRouter.use((req, res) => {
    res.status(404).json({ code: 'not_found', message: 'Not found' });
  });

  // eslint-disable-next-line no-unused-vars
  apiRouter.use((err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ code: 'invalid_json', message: 'Invalid JSON body' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ code: 'too_large', message: 'Request too large' });
    }
    console.error(`${brand.logPrefix} ${req.method} ${req.originalUrl} failed:`, err && err.stack ? err.stack : err);
    if (res.headersSent) {
      return;
    }
    res.status(500).json({ code: 'server_error', message: 'An error occured' });
  });

  router.use('/api', apiRouter);

  // MCP endpoint (AI agents, authenticated with an agent key)
  const mcpRouter = express.Router();
  mcpRouter.use(middleware.isAuthorizedIP);
  mcpRouter.use(express.json({ limit: '1mb' }));
  mcpRouter.use(mcpServer.parseErrorHandler);
  mcpRouter.use(middleware.requireFeature('agents'));
  mcpRouter.post('/', asyncHandler(mcpServer.post));
  mcpRouter.get('/', mcpServer.get);
  mcpRouter.delete('/', mcpServer.del);
  mcpRouter.use((req, res) => {
    res.status(404).json({ error: 'not_found' });
  });
  // eslint-disable-next-line no-unused-vars
  mcpRouter.use((err, req, res, next) => {
    console.error(`${brand.logPrefix} MCP request failed:`, err && err.stack ? err.stack : err);
    if (res.headersSent) {
      return;
    }
    res.status(500).json({ error: 'server_error' });
  });

  router.use('/mcp', mcpRouter);

  // UI (static files + SPA fallback)
  router.use(require('./src/ui')({ uiDir: path.join(__dirname, 'ui') }));

  // For the host app and the tests
  router.backdesk = {
    ready,
    store,
    getLicense: () => state.getLicense()
  };

  return router;
};

// Time before another try, when the database could not be read
const DIRECT_RETRY_MS = 5000;

// `database` option: the tables are read at boot, which takes a round trip to the database. The router is
// returned at once and answers when the panel is built, so mounting stays one synchronous line.
const direct = options => {
  if (typeof options.models !== 'undefined') {
    throw new Error(`${brand.name}: pass either "models" or "database", not both`);
  }
  const directLib = require('./src/direct');
  const { database, ...rest } = options;
  // A wrong option or a missing driver stops the boot here
  const connection = directLib.open(database);

  let panel = null;
  // A configuration that is refused: trying again would not help
  let broken = false;
  let pending = false;
  let attempt = null;
  let lastTry = 0;

  const start = () => {
    pending = true;
    lastTry = Date.now();
    attempt = directLib.introspect(connection)
      .then(({ models, skipped }) => {
        if (options.silent !== true) {
          const left = skipped.length ? `, left out: ${skipped.map(entry => `${entry.table} (${entry.reason})`).join(', ')}` : '';
          console.log(`${brand.logPrefix} ${models.length} table${models.length > 1 ? 's' : ''} read from the database${left}`);
        }
        try {
          panel = build({ ...rest, models });
        }
        catch(e) {
          broken = true;
          throw e;
        }
        return panel.backdesk.ready;
      })
      .catch(e => {
        if (e && e.isConfigError) {
          broken = true;
        }
        console.error(`${brand.logPrefix} Initialization failed:`, e && e.message);
        return false;
      })
      .then(result => {
        pending = false;
        return result;
      });
    return attempt;
  };

  const ready = start();

  const router = express.Router();
  router.use((req, res, next) => {
    // The database was not reachable at boot: tried again when somebody comes
    if (!panel && !broken && !pending && Date.now() - lastTry > DIRECT_RETRY_MS) {
      start();
    }
    attempt.then(() => {
      if (!panel) {
        res.setHeader('Retry-After', '5');
        return res.status(503).json({ code: 'not_ready', message: `${brand.name} could not start, see the logs of the server` });
      }
      panel(req, res, next);
    }).catch(next);
  });

  router.backdesk = {
    ready,
    get store() {
      return panel ? panel.backdesk.store : null;
    },
    getLicense: async () => {
      await ready;
      return panel ? panel.backdesk.getLicense() : null;
    },
    // Closes the connection this mode opened
    close: () => connection.sequelize.close()
  };

  return router;
};

const backdesk = (options = {}) => {
  if (typeof options.database !== 'undefined' && options.database !== null) {
    return direct(options);
  }
  return build(options);
};

module.exports = backdesk;
module.exports.default = backdesk;
// The same panel as a fetch handler, `async (Request) => Response`, for Next.js, Hono, Bun… (src/web.js)
module.exports.web = require('./src/web')(backdesk);
// For the `password` of a user: a hash that can be committed instead of the plain text
module.exports.hashPassword = password => passwords.hash(String(password));
module.exports.memoryStore = () => storeLib.memory();
module.exports.license = { verify: license.verify };
module.exports.brand = brand;
