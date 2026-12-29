// Data API (ex adminmate-express-core): same paths and bodies, under <mount>/api.
// A session is required; the permissions come from `req.bd.perms`.
const express = require('express');
const guard = require('./guard');
const perm = require('./perm');
const { asyncHandler } = require('../utils');

module.exports = ({ conf, api, auth, middleware, audit, actionsCtrl }) => {
  const router = express.Router();

  const exportCtrl = require('./export')(conf, api);
  const revealCtrl = require('./reveal')({ conf, api, auth, audit });
  const agentsCtrl = require('./agents')(conf, api, actionsCtrl, audit);

  const session = [middleware.requireSession, perm.attach];
  const canAccessModelOrReferenced = perm.canAccessModelOrReferenced(conf, api);
  const agentsFeature = middleware.requireFeature('agents');
  // The labels of the referenced records come from the model settings, never from the browser
  const refFields = require('./ref-fields')({ conf, api }).enforce;

  // The connector handlers are (req, res) functions that may reject
  const h = handler => asyncHandler((req, res) => handler(req, res));

  // Actions
  router.get('/models/:model/actions', session, perm.canAccessModel, h(actionsCtrl.getMatching));
  router.post('/models/:model/actions/:ca', session, perm.canAccessModel, perm.canExecuteCA, h(actionsCtrl.getExecute));

  // Agent requests (human approval) & logs
  router.get('/agent_requests', session, agentsFeature, h(agentsCtrl.listRequests));
  router.get('/agent_logs', session, agentsFeature, h(agentsCtrl.listLogs));
  router.post('/models/:model/agent_requests/:id/approve', session, agentsFeature, perm.canAccessModel, h(agentsCtrl.approve));
  router.post('/models/:model/agent_requests/:id/reject', session, agentsFeature, perm.canAccessModel, h(agentsCtrl.reject));

  // CRUD endpoints
  router.get('/models/:model', session, perm.canAccessModel, guard.parseQuery, refFields, perm.canUseSegment, h(api.modelGetAll));
  router.get('/models/:model/autocomplete', session, canAccessModelOrReferenced, guard.parseQuery, refFields, h(api.modelGetAutocomplete));
  router.get('/models/:model/refs', session, canAccessModelOrReferenced, guard.parseQuery, refFields, h(api.modelGetRefs));

  router.post('/models/:model/create', session, perm.canAccessModel, perm.canCreate,
    audit.after((req, body) => {
      const id = body && body.data && body.data.id;
      if (id === null || typeof id === 'undefined') {
        return null;
      }
      return { type: 'create', model_slug: req.params.model, item_ids: [String(id)] };
    }),
    h(api.modelPostOne));

  router.get('/models/:model/:id', session, perm.canAccessModel, guard.parseQuery, refFields, h(api.modelGetOne));

  // The value of a masked field of one record, for an admin who confirms who they are
  router.post('/models/:model/:id/reveal', session, perm.canAccessModel, h(revealCtrl.reveal));

  router.put('/models/:model/:id', session, perm.canAccessModel, perm.canUpdate,
    audit.after((req, body) => {
      const fields = Object.keys((req.body && req.body.data) || {});
      // An empty update answers {} and changes nothing
      if (!fields.length || !body || !body.data) {
        return null;
      }
      return { type: 'update', model_slug: req.params.model, item_ids: [String(req.params.id)], fields };
    }),
    h(api.modelPutOne));

  router.delete('/models/:model', session, perm.canAccessModel, perm.canDelete,
    audit.after((req, body) => {
      const ids = req.body && req.body.ids;
      if (!Array.isArray(ids) || !ids.length || (body && body.deletedCount === 0)) {
        return null;
      }
      return { type: 'delete', model_slug: req.params.model, item_ids: ids.map(String) };
    }),
    h(api.modelDeleteSome));

  // Other endpoints
  // `refFields`: an export of a whole list searches through the same references as the list
  router.post('/models/:model/export_csv', session, perm.canAccessModel, refFields, h(exportCtrl.exportCSV));

  return router;
};
