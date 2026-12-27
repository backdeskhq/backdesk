// /api/app/* (session required)
const express = require('express');
const { asyncHandler } = require('../utils');

module.exports = ctx => {
  const { middleware } = ctx;
  const router = express.Router();

  const bootstrap = require('./bootstrap')(ctx);
  const settings = require('./settings')(ctx);
  const users = require('./users')(ctx);
  const roles = require('./roles')({ ...ctx, users });
  const dashboards = require('./dashboards')(ctx);
  const feed = require('./feed')(ctx);
  const agents = require('./agents')(ctx);

  const h = asyncHandler;
  const admin = middleware.requireAdmin;
  const dashboardSection = middleware.requireSection('dashboard');
  const agentsFeature = middleware.requireFeature('agents');

  router.use(middleware.requireSession);

  router.get('/bootstrap', h(bootstrap.getBootstrap));

  // Settings & account
  router.put('/account', h(settings.putAccount));

  // Users and custom roles are read-only: they come from the configuration
  router.get('/users', h(users.getUsers));
  router.get('/roles', admin, h(roles.getRoles));

  // Dashboards and grids (dashboards, overview pages of the models): declared in the code, read-only
  router.get('/dashboards', dashboardSection, h(dashboards.getDashboards));
  router.get('/dashboards/:id_or_slug', dashboardSection, h(dashboards.getDashboard));
  router.get('/grid/:section/:section_id', h(dashboards.getGrid));
  // The `query` function of a chart, for whoever can see its dashboard (or its model, for an overview)
  router.post('/blocks/:id/query', h(dashboards.runQuery));

  // Feed
  router.get('/feed', h(feed.getMultiple));
  router.post('/feed', h(feed.postOne));
  router.get('/feed_updates', h(feed.getUpdates));
  router.post('/mark_activity_as_read', h(feed.markHasSeen));
  router.put('/feed/:activity_id', h(feed.putOne));
  router.delete('/feed/:activity_id', h(feed.deleteOne));

  // License
  router.get('/license', h(settings.getLicense));
  router.put('/license', admin, h(settings.putLicense));
  router.delete('/license', admin, h(settings.deleteLicense));

  // Agent keys (MCP). Revoking stays possible without the license.
  router.get('/agents', admin, agentsFeature, h(agents.getAgents));
  router.post('/agents', admin, agentsFeature, h(agents.postAgent));
  router.delete('/agents/:id', admin, h(agents.deleteAgent));

  return router;
};
