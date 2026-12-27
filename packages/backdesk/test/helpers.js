const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const request = require('supertest');
const backdesk = require('../index');

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };

// The private key of the licenses is not in this repository: BACKDESK_LICENSE_PRIVATE_KEY_FILE says where it
// is, or it sits in .keys/ at the root (ignored by git)
const PRIVATE_KEY_PATH = process.env.BACKDESK_LICENSE_PRIVATE_KEY_FILE || path.join(__dirname, '..', '..', '..', '.keys', 'license-private.pem');
// BACKDESK_TEST_NO_KEYS=1 runs the suite like a machine without the key does (the CI)
const hasPrivateKey = process.env.BACKDESK_TEST_NO_KEYS !== '1' && fs.existsSync(PRIVATE_KEY_PATH);

// Test license keys are signed with the real private key (tests are skipped without it)
// (the same format as the vendor's own tool: BD1.<payload>.<signature>, Ed25519)
const issueLicense = (overrides = {}) => {
  const payload = {
    id: `lic_${crypto.randomBytes(8).toString('hex')}`,
    email: 'buyer@example.com',
    plan: 'pro',
    projects: 1,
    issued_at: overrides.issuedAt || new Date().toISOString().slice(0, 10)
  };
  if (overrides.email) {
    payload.email = overrides.email.toLowerCase();
  }
  if (overrides.projects) {
    payload.projects = overrides.projects;
  }
  const bytes = Buffer.from(JSON.stringify(payload), 'utf8');
  const signature = crypto.sign(null, bytes, crypto.createPrivateKey(fs.readFileSync(PRIVATE_KEY_PATH, 'utf8')));
  return `BD1.${bytes.toString('base64url')}.${signature.toString('base64url')}`;
};

const OWNER = { email: 'owner@example.com', firstname: 'Olive', lastname: 'Owner', password: 'owner-password' };

// The users of the tests, unless a test passes its own `users` or `auth`
const USERS = [{ ...OWNER, role: 'admin' }];

// An Express app with Backdesk mounted at /admin
const createApp = (options = {}) => {
  const access = options.users || options.auth ? {} : { users: USERS };
  const admin = backdesk({ silent: true, ...access, ...options });
  const app = express();
  app.use('/admin', admin);
  return { app, admin };
};

// Signs in with a password; returns the agent (its cookie jar holds the session)
const login = async (app, { email, password }) => {
  const agent = request.agent(app);
  const res = await agent.post('/admin/api/auth/login').set(XHR).send({ email, password });
  expect(res.status).toBe(200);
  return agent;
};

// Returns a signed-in agent for the admin of `USERS`
const setupOwner = async (app, admin) => {
  await admin.backdesk.ready;
  return login(app, OWNER);
};

module.exports = {
  XHR,
  OWNER,
  hasPrivateKey,
  issueLicense,
  createApp,
  USERS,
  login,
  setupOwner,
  request
};
