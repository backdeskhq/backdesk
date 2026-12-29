// Agent requests (human approval of actions proposed by AI agents) & agent logs
// (ex adminmate-express-core/src/controllers/agents.js). The storage is the generic
// `_backdesk` store (`api.agentStore`), whatever the database.
const invoke = require('./invoke');

// Records named in a request: the ones whose label is looked up
const MAX_LABELLED_ITEMS = 5;

module.exports = (_conf, api, actionsCtrl, audit) => {
  const fnHelper = require('./helpers')(_conf);
  const refFields = require('./ref-fields')({ conf: _conf, api });

  // Whoever approves must know what the action is about: each request gets the labels of its
  // records ("Brightline Freight" instead of an id), from the reference fields of the model.
  // -> { "<model>:<id>": label }. One query per model, never fails the listing.
  const labelsOf = async requests => {
    const idsByModel = new Map();
    requests.forEach(request => {
      if (!_conf.models.some(m => m.slug === request.model)) {
        return;
      }
      const ids = idsByModel.get(request.model) || new Set();
      (Array.isArray(request.item_ids) ? request.item_ids : []).slice(0, MAX_LABELLED_ITEMS).forEach(id => ids.add(String(id)));
      idsByModel.set(request.model, ids);
    });

    const labels = {};
    for (const [model, ids] of idsByModel) {
      if (ids.size === 0) {
        continue;
      }
      try {
        const response = await invoke(api.modelGetRefs, {
          params: { model },
          query: { ids: Array.from(ids).slice(0, 200) },
          headers: { 'am-ref-fields': refFields.compute() }
        });
        const rows = response && response.status < 400 && response.body && Array.isArray(response.body.data) ? response.body.data : [];
        rows.forEach(row => {
          labels[`${model}:${row.value}`] = row.label === null || typeof row.label === 'undefined' ? String(row.value) : String(row.label);
        });
      }
      catch(e) {
        // The ids are shown instead
      }
    }
    return labels;
  };

  const toInt = (value, fallback, max) => {
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return fallback;
    }
    return Math.min(parsed, max);
  };

  const listRequests = async (req, res) => {
    const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : null;
    const limit = toInt(req.query.limit, 50, 200);
    const model = typeof req.query.model === 'string' && req.query.model ? req.query.model : null;

    // Restrict to authorized models
    let models = null;
    if (!req.permData || !Array.isArray(req.permData.authorized_models)) {
      return res.status(403).json({ code: 'not_authorized' });
    }
    if (!req.permData.authorized_models.includes('*')) {
      models = req.permData.authorized_models;
    }
    if (model) {
      if (models && !models.includes(model)) {
        return res.status(403).json({ code: 'not_authorized' });
      }
      models = [model];
    }

    try {
      const list = await api.agentStore.listRequests({ status, models, limit });
      const labels = await labelsOf(list);
      res.json({
        list: list.map(request => ({
          ...request,
          // [{ id, label }] for the first records of the request
          items: (Array.isArray(request.item_ids) ? request.item_ids : []).slice(0, MAX_LABELLED_ITEMS).map(id => ({
            id: String(id),
            label: labels[`${request.model}:${id}`] || String(id)
          }))
        })),
        agent_store: true
      });
    }
    catch(e) {
      res.status(500).json({ message: 'Unable to list agent requests' });
    }
  };

  const listLogs = async (req, res) => {
    if (!req.bd.perms.is_admin) {
      return res.status(403).json({ code: 'not_authorized' });
    }

    const limit = toInt(req.query.limit, 100, 500);
    const keyId = typeof req.query.key_id === 'string' && req.query.key_id ? req.query.key_id : null;
    const model = typeof req.query.model === 'string' && req.query.model ? req.query.model : null;

    try {
      const list = await api.agentStore.listLogs({ limit, key_id: keyId, model });
      res.json({ list, agent_store: true });
    }
    catch(e) {
      res.status(500).json({ message: 'Unable to list agent logs' });
    }
  };

  const getPendingRequest = async (req, res) => {
    const request = await api.agentStore.getRequest(req.params.id).catch(() => null);
    if (!request || request.model !== req.params.model) {
      res.status(404).json({ message: 'Request not found' });
      return null;
    }

    if (request.status !== 'pending') {
      res.status(409).json({ message: `Request already ${request.status}`, request });
      return null;
    }

    return request;
  };

  const alreadyDecided = res => {
    return res.status(409).json({ code: 'already_decided', message: 'This request has already been decided' });
  };

  const canDecide = (req, actionCode) => {
    const perms = req.modelPermData && req.modelPermData.can_use_actions;
    return Array.isArray(perms) && (perms.includes('*') || perms.includes(actionCode));
  };

  // Who decides comes from the session, never from the body
  const decidedBy = req => {
    const user = req.bd.user;
    return {
      user_id: user._id,
      name: `${user.firstname || ''} ${user.lastname || ''}`.trim() || user.email
    };
  };

  const approve = async (req, res) => {
    const request = await getPendingRequest(req, res);
    if (!request) {
      return;
    }

    if (!canDecide(req, request.action_code)) {
      return res.status(403).json({ code: 'not_authorized' });
    }

    const currentModel = fnHelper.getModelObject(request.model);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // The decision is taken once: two approvals arriving together must not run the action twice
    if (!await api.agentStore.claimRequest(request._id)) {
      return alreadyDecided(res);
    }

    const claimed = await api.agentStore.updateRequest(request._id, {
      status: 'approved',
      decided_by: decidedBy(req),
      decided_at: new Date().toISOString()
    });
    if (!claimed) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const whereClause = api.getModelWhereClause(currentModel, request.item_ids);
    const attrs = {
      ids: request.item_ids,
      data: request.data,
      whereClause,
      agent: {
        key_id: request.agent && request.agent.key_id,
        name: request.agent && request.agent.name,
        request_id: String(request._id)
      }
    };

    const execution = await actionsCtrl.executeAction(request.model, request.action_code, attrs);

    const patch = {
      status: execution.ok ? 'executed' : 'failed',
      result: execution.ok ? execution.json : null,
      error: execution.ok ? null : (execution.json && execution.json.message) || 'Action failed'
    };

    if (execution.ok) {
      await audit.safeWrite({
        type: 'action',
        model_slug: request.model,
        item_ids: request.item_ids,
        action_code: request.action_code,
        user_id: req.bd.user._id,
        agent: request.agent
      });
    }

    const updated = await api.agentStore.updateRequest(request._id, patch).catch(() => null);
    res.json({ request: updated || { ...claimed, ...patch } });
  };

  const reject = async (req, res) => {
    const request = await getPendingRequest(req, res);
    if (!request) {
      return;
    }

    if (!canDecide(req, request.action_code)) {
      return res.status(403).json({ code: 'not_authorized' });
    }

    // The decision is taken once: a rejection cannot cross an approval that is running the action
    if (!await api.agentStore.claimRequest(request._id)) {
      return alreadyDecided(res);
    }

    const body = req.body || {};
    const patch = {
      status: 'rejected',
      decided_by: decidedBy(req),
      decided_at: new Date().toISOString(),
      reason: typeof body.reason === 'string' ? body.reason.slice(0, 1000) : null
    };

    const updated = await api.agentStore.updateRequest(request._id, patch).catch(() => null);
    res.json({ request: updated || { ...request, ...patch } });
  };

  return {
    listRequests,
    listLogs,
    approve,
    reject
  };
};
