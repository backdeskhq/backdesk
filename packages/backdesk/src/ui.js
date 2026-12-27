// Serves the built UI (packages/ui -> packages/backdesk/ui).
//   <mount>/assets/*   hashed files, cached for a year
//   anything else      index.html (SPA fallback), rewritten per request for the mount path
// /api and /mcp are handled before this router and never fall through to it.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const brand = require('./brand');

const escapeAttr = value => String(value)
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

// JSON that is safe inside a <script> element
const scriptJson = value => JSON.stringify(value)
  .replace(/</g, '\\u003c')
  .replace(/>/g, '\\u003e')
  .replace(/&/g, '\\u0026')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');

const placeholder = () => [
  '<!doctype html>',
  '<html lang="en">',
  '<head>',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  `<title>${brand.name}</title>`,
  '</head>',
  '<body style="font-family: system-ui, sans-serif; max-width: 560px; margin: 80px auto; padding: 0 24px; color: #1f2328;">',
  `<h1 style="font-size: 20px;">${brand.name} is running, but its UI is not built</h1>`,
  '<p>The API is up. Build the interface with:</p>',
  '<pre style="background: #f3f4f6; padding: 12px 16px; border-radius: 6px;">npm run build:ui</pre>',
  '<p>then reload this page.</p>',
  '</body>',
  '</html>'
].join('\n');

module.exports = ({ uiDir }) => {
  const router = express.Router();
  const indexPath = path.join(uiDir, 'index.html');

  // index.html is read once (and again only when the file changes: a rebuild in dev)
  let cached = null;

  const loadIndex = async () => {
    let stat;
    try {
      stat = await fs.promises.stat(indexPath);
    }
    catch(e) {
      cached = null;
      return null;
    }
    if (!cached || cached.mtimeMs !== stat.mtimeMs) {
      cached = { mtimeMs: stat.mtimeMs, html: await fs.promises.readFile(indexPath, 'utf8') };
    }
    return cached.html;
  };

  const render = (html, mount, nonce) => {
    const base = mount || '';
    const config = { base: base || '/', api: `${base}/api` };
    const script = `<script nonce="${nonce}">window.${brand.globalName} = ${scriptJson(config)}</script>`;

    // Vite builds with `base: './'`: relative URLs are anchored to the mount path
    let output = html.replace(/(\s(?:src|href)=["'])\.\//g, (match, prefix) => `${prefix}${escapeAttr(base)}/`);

    // The scripts of our own build (the inline theme snippet included) get the nonce of the CSP
    output = output.replace(/<script(?![^>]*\snonce=)/gi, () => `<script nonce="${nonce}"`);

    if (/<\/head>/i.test(output)) {
      output = output.replace(/<\/head>/i, () => `${script}</head>`);
    }
    else {
      output = `${script}${output}`;
    }
    return output;
  };

  const setSecurityHeaders = (res, nonce) => {
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'`,
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'"
    ].join('; '));
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Record ids and filters are in URLs: never leak them in a Referer
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-cache');
  };

  const sendIndex = async (req, res) => {
    const nonce = crypto.randomBytes(16).toString('base64');
    const html = await loadIndex();
    setSecurityHeaders(res, nonce);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (html === null) {
      return res.status(200).send(placeholder());
    }
    res.status(200).send(render(html, req.bdMount, nonce));
  };

  const notFound = (req, res) => {
    res.status(404).type('text/plain').send('Not found');
  };

  // Hashed assets: long cache
  router.use('/assets', express.static(path.join(uiDir, 'assets'), {
    index: false,
    immutable: true,
    maxAge: '1y',
    setHeaders: res => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }
  }));
  router.use('/assets', notFound);

  router.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return notFound(req, res);
    }
    // The raw index.html is never served as a static file (it must be rewritten)
    if (req.path === '/' || req.path === '/index.html') {
      return sendIndex(req, res).catch(next);
    }
    next();
  });

  // Other files of the build (favicon, manifest...)
  router.use(express.static(uiDir, {
    index: false,
    maxAge: '1h',
    setHeaders: res => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }
  }));

  // SPA fallback. Paths with a dot are routes too (a record id such as `john.doe`);
  // only a missing file under /assets is a 404 (handled above).
  router.use((req, res, next) => {
    sendIndex(req, res).catch(next);
  });

  return router;
};

