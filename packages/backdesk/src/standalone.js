// `npx backdesk start`: the panel as a server of its own, for an app that cannot mount it (another
// framework, another language). The configuration stays a file of code, next to the app:
//
//   // backdesk.config.js
//   module.exports = {
//     database: process.env.DATABASE_URL,
//     users: [{ email: 'you@example.com', role: 'admin', password: process.env.ADMIN_PASSWORD }],
//     port: 3000
//   };
//
// Without a file, three environment variables are enough: DATABASE_URL, BACKDESK_ADMIN_EMAIL and
// BACKDESK_ADMIN_PASSWORD.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const express = require('express');
const brand = require('./brand');

const CONFIG_FILES = ['backdesk.config.js', 'backdesk.config.cjs', 'backdesk.config.mjs'];
const DEFAULT_PORT = 3000;

// Keys of the file that set the server, not the panel
const SERVER_KEYS = ['port', 'host', 'trustProxy'];

const fail = message => {
  throw new Error(message);
};

// --config file, --port 3000 (or --config=file)
const readFlags = args => {
  const flags = {};
  for (let i = 0; i < args.length; i += 1) {
    const match = /^--(config|port|host)(?:=(.*))?$/.exec(args[i]);
    if (!match) {
      fail(`Unknown argument "${args[i]}". Usage: backdesk start [--config <file>] [--port <port>] [--host <host>]`);
    }
    if (typeof match[2] === 'string') {
      flags[match[1]] = match[2];
    }
    else {
      i += 1;
      flags[match[1]] = args[i];
    }
    if (!flags[match[1]]) {
      fail(`--${match[1]} needs a value`);
    }
  }
  return flags;
};

const findConfigFile = (cwd, flag) => {
  if (flag) {
    const file = path.resolve(cwd, flag);
    if (!fs.existsSync(file)) {
      fail(`No configuration file at ${file}`);
    }
    return file;
  }
  const name = CONFIG_FILES.find(candidate => fs.existsSync(path.join(cwd, candidate)));
  return name ? path.join(cwd, name) : null;
};

// CommonJS or ES module; an object, or a function (possibly async) that returns one
const loadConfigFile = async file => {
  const loaded = await import(pathToFileURL(file).href);
  let config = loaded && typeof loaded.default !== 'undefined' ? loaded.default : loaded;
  if (typeof config === 'function') {
    config = await config();
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    fail(`${file} must export the options of ${brand.name} as an object`);
  }
  return config;
};

const fromEnvironment = env => {
  if (!env.DATABASE_URL) {
    fail(`No configuration: add a backdesk.config.js file, or set DATABASE_URL, BACKDESK_ADMIN_EMAIL and BACKDESK_ADMIN_PASSWORD`);
  }
  if (!env.BACKDESK_ADMIN_EMAIL || !env.BACKDESK_ADMIN_PASSWORD) {
    fail('Without a configuration file, BACKDESK_ADMIN_EMAIL and BACKDESK_ADMIN_PASSWORD say who signs in');
  }
  return {
    database: env.DATABASE_URL,
    users: [{ email: env.BACKDESK_ADMIN_EMAIL, role: 'admin', password: env.BACKDESK_ADMIN_PASSWORD }]
  };
};

const readPort = value => {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    fail(`Invalid port "${value}"`);
  }
  return port;
};

// Starts the server. -> { server, url, admin }
const start = async ({ args = [], env = process.env, cwd = process.cwd() } = {}) => {
  const backdesk = require('../index');
  const flags = readFlags(args);
  const file = findConfigFile(cwd, flags.config);
  const config = file ? await loadConfigFile(file) : fromEnvironment(env);

  const options = {};
  Object.keys(config).filter(key => !SERVER_KEYS.includes(key)).forEach(key => {
    options[key] = config[key];
  });

  const port = readPort(flags.port || env.PORT || config.port || DEFAULT_PORT);
  const host = flags.host || config.host || undefined;

  const app = express();
  app.disable('x-powered-by');
  app.set('backdesk host', true);
  // Behind a reverse proxy: the address of the visitor and https are read from its headers
  if (typeof config.trustProxy !== 'undefined') {
    app.set('trust proxy', config.trustProxy);
  }
  const admin = backdesk(options);
  app.use(admin);

  if (!(await admin.backdesk.ready)) {
    fail(`${brand.name} could not start`);
  }

  const server = await new Promise((resolve, reject) => {
    const listening = app.listen(port, host, () => resolve(listening));
    listening.once('error', reject);
  });
  const address = server.address();
  const url = `http://${host || 'localhost'}:${address.port}`;
  if (options.silent !== true) {
    console.log(`${brand.name} listens on ${url}`);
  }
  return { server, url, admin };
};

module.exports = { start };
