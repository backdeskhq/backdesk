// backdesk.web(options): the panel as a fetch handler, `async (Request) => Response`, for the hosts that are not
// Express: Next.js (route handlers), Hono, Bun, Deno, or anything else that speaks the Web standard.
//
//   const admin = backdesk.web({ database: process.env.DATABASE_URL, users, basePath: '/admin' });
//   export { admin as GET, admin as POST, admin as PUT, admin as DELETE };     // Next.js, app/admin/[[...path]]/route.js
//   app.all('/admin/*', c => admin(c.req.raw));                                // Hono
//
// The panel itself stays the Express router: each Request is turned into the request and response objects of
// Node, handed to it, and what it wrote is returned as a Response. Nothing listens on a port.
const http = require('http');
const { Duplex } = require('stream');
const express = require('express');
const brand = require('./brand');

// The API reads JSON bodies of 1 MB at most: beyond that a request is refused before it is read in full
const MAX_BODY_BYTES = 2 * 1024 * 1024;

// Statuses whose Response cannot carry a body
const EMPTY_STATUSES = [101, 204, 205, 304];

const fail = message => {
  throw new Error(`${brand.name}: ${message}`);
};

// '/admin', '/internal/back-office', or '' at the root
const readBasePath = value => {
  if (typeof value === 'undefined' || value === null || value === '' || value === '/') {
    return '';
  }
  if (typeof value !== 'string' || !/^\/[^?#]*$/.test(value) || value.includes('//')) {
    fail('the "basePath" option must be the path the panel is served at, such as "/admin"');
  }
  return value.replace(/\/+$/, '');
};

// The connection Node would have given: where the visitor comes from and whether it is https
const fakeSocket = url => {
  const socket = new Duplex({ read() {}, write(chunk, encoding, callback) { callback(); } });
  socket.remoteAddress = '127.0.0.1';
  socket.encrypted = url.protocol === 'https:';
  return socket;
};

const readBody = async request => {
  if (request.method === 'GET' || request.method === 'HEAD' || !request.body) {
    return null;
  }
  const declared = Number(request.headers.get('content-length'));
  if (declared > MAX_BODY_BYTES) {
    return 'too_large';
  }
  const chunks = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return 'too_large';
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
};

const toNodeRequest = (request, url, body) => {
  const req = new http.IncomingMessage(fakeSocket(url));
  req.method = request.method;
  req.url = `${url.pathname}${url.search}`;
  req.httpVersion = '1.1';
  req.httpVersionMajor = 1;
  req.httpVersionMinor = 1;
  request.headers.forEach((value, name) => {
    const key = name.toLowerCase();
    // Node joins the repeated headers, except the cookies
    req.headers[key] = typeof req.headers[key] === 'string' ? `${req.headers[key]}${key === 'cookie' ? '; ' : ', '}${value}` : value;
    req.rawHeaders.push(name, value);
  });
  if (!req.headers.host) {
    req.headers.host = url.host;
  }
  // The body is already read: its length is known, whatever the way it was sent
  delete req.headers['transfer-encoding'];
  if (body) {
    req.headers['content-length'] = String(body.length);
    req.push(body);
  }
  else {
    delete req.headers['content-length'];
  }
  req.push(null);
  return req;
};

const toBuffer = (chunk, encoding) => {
  if (Buffer.isBuffer(chunk)) {
    return chunk;
  }
  if (chunk instanceof Uint8Array) {
    return Buffer.from(chunk);
  }
  return Buffer.from(String(chunk), typeof encoding === 'string' ? encoding : 'utf8');
};

// A response of Node that keeps what is written to it, and resolves with a Response when it ends
const toNodeResponse = req => {
  const res = new http.ServerResponse(req);
  const chunks = [];
  let started = false;
  let settle;
  const done = new Promise(resolve => {
    settle = resolve;
  });

  Object.defineProperty(res, 'headersSent', { get: () => started });

  res.writeHead = (statusCode, ...rest) => {
    res.statusCode = statusCode;
    const headers = rest.find(entry => entry && typeof entry === 'object');
    if (Array.isArray(headers)) {
      for (let i = 0; i + 1 < headers.length; i += 2) {
        res.setHeader(headers[i], headers[i + 1]);
      }
    }
    else if (headers) {
      Object.keys(headers).forEach(name => res.setHeader(name, headers[name]));
    }
    return res;
  };

  res.write = (chunk, encoding, callback) => {
    started = true;
    if (chunk !== null && typeof chunk !== 'undefined' && chunk.length) {
      chunks.push(toBuffer(chunk, encoding));
    }
    const after = typeof encoding === 'function' ? encoding : callback;
    if (typeof after === 'function') {
      after();
    }
    return true;
  };

  res.end = (chunk, encoding, callback) => {
    if (res.finished) {
      return res;
    }
    if (typeof chunk !== 'function' && chunk !== null && typeof chunk !== 'undefined' && chunk.length) {
      chunks.push(toBuffer(chunk, encoding));
    }
    started = true;
    res.finished = true;

    const headers = new Headers();
    const written = res.getHeaders();
    Object.keys(written).forEach(name => {
      const value = written[name];
      if (Array.isArray(value)) {
        value.forEach(entry => headers.append(name, String(entry)));
      }
      else if (typeof value !== 'undefined') {
        headers.set(name, String(value));
      }
    });
    // The length is the one of the body below
    headers.delete('transfer-encoding');
    headers.delete('connection');
    const empty = EMPTY_STATUSES.includes(res.statusCode) || req.method === 'HEAD';
    settle(new Response(empty ? null : Buffer.concat(chunks), { status: res.statusCode, headers }));

    res.emit('finish');
    res.emit('close');
    const after = [chunk, encoding, callback].find(entry => typeof entry === 'function');
    if (after) {
      after();
    }
    return res;
  };

  return { res, done };
};

module.exports = backdesk => (options = {}) => {
  const { basePath: basePathOption, trustProxy, ...rest } = options;
  const basePath = readBasePath(basePathOption);

  // Built at the first request, not when the module is loaded: Next.js loads the route files while it
  // builds the app, where the database may be out of reach and its URL not even set.
  let app = null;
  let router = null;
  const boot = () => {
    if (app) {
      return;
    }
    const created = backdesk(rest);
    const host = express();
    host.disable('x-powered-by');
    host.set('backdesk host', true);
    // Behind a proxy or a platform (Vercel, Fly, Render…): the address of the visitor and https are read
    // from its headers. Off by default: without a proxy, anybody could write those headers.
    if (typeof trustProxy !== 'undefined') {
      host.set('trust proxy', trustProxy);
    }
    host.use(basePath || '/', created);
    router = created;
    app = host;
  };

  const handler = async request => {
    // A wrong option throws here, at each request, as it would at the boot of an Express app
    boot();
    const url = new URL(request.url);
    const body = await readBody(request);
    if (body === 'too_large') {
      return new Response(JSON.stringify({ code: 'too_large', message: 'Request too large' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }
    const req = toNodeRequest(request, url, body);
    const { res, done } = toNodeResponse(req);
    app(req, res);
    return done;
  };

  // `ready`, `store`, `getLicense`, `close`: those of the router, which this call builds if needed
  Object.defineProperty(handler, 'backdesk', {
    get: () => {
      boot();
      return router.backdesk;
    }
  });
  return handler;
};
