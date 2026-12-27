// Storage for AI agent action requests (human approval workflow) and agent call logs.
// Ported from adminmate-express-mongoose/src/agent-store.js to the generic `_backdesk`
// store, so it works the same on MongoDB and on SQL:
//   agent_request  ref = model slug
//   agent_log      ref = agent key id
const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'executed', 'failed'];
const SCAN_LIMIT = 2000;

module.exports = store => {
  const clampLimit = (limit, fallback, max) => {
    const parsed = parseInt(limit, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return fallback;
    }
    return Math.min(parsed, max);
  };

  // Legacy shape: `created_at` (the store exposes `created_date`)
  const format = doc => {
    if (!doc) {
      return null;
    }
    const { created_date: createdDate, updated_date: updatedDate, ...rest } = doc;
    return { ...rest, created_at: createdDate, updated_at: updatedDate };
  };

  const createRequest = async ({ model, action_code, action_label, item_ids, data, agent }) => {
    const doc = await store.insert('agent_request', {
      model: String(model),
      action_code: String(action_code),
      action_label: action_label ? String(action_label) : '',
      item_ids: Array.isArray(item_ids) ? item_ids.map(String) : [],
      data: data && typeof data === 'object' ? data : {},
      agent: {
        key_id: agent && agent.key_id ? String(agent.key_id) : 'unknown',
        name: agent && agent.name ? String(agent.name) : 'Agent'
      },
      status: 'pending',
      decided_by: { user_id: null, name: null },
      decided_at: null,
      reason: null,
      result: null,
      error: null
    }, { ref: String(model) });
    return format(doc);
  };

  const getRequest = async id => {
    return format(await store.get('agent_request', String(id || '')));
  };

  const listRequests = async ({ status = null, models = null, model = null, limit = 50 } = {}) => {
    const query = { order: 'desc', limit: SCAN_LIMIT };
    if (Array.isArray(models)) {
      query.refIn = models.map(String);
    }
    else if (model) {
      query.ref = String(model);
    }
    let docs = await store.find('agent_request', query);
    if (status && REQUEST_STATUSES.includes(status)) {
      docs = docs.filter(doc => doc.status === status);
    }
    return docs.slice(0, clampLimit(limit, 50, 200)).map(format);
  };

  const updateRequest = async (id, patch) => {
    const allowed = ['status', 'decided_by', 'decided_at', 'reason', 'result', 'error'];
    const safePatch = {};
    Object.keys(patch || {}).forEach(key => {
      if (allowed.includes(key)) {
        safePatch[key] = patch[key];
      }
    });
    if (safePatch.status && !REQUEST_STATUSES.includes(safePatch.status)) {
      return null;
    }
    return format(await store.update('agent_request', String(id || ''), safePatch));
  };

  const log = async ({ agent, tool, model, params, success, error, duration_ms }) => {
    const keyId = agent && agent.key_id ? String(agent.key_id) : 'unknown';
    await store.insert('agent_log', {
      agent: {
        key_id: keyId,
        name: agent && agent.name ? String(agent.name) : 'Agent'
      },
      tool: String(tool || 'unknown'),
      model: model ? String(model) : null,
      params: typeof params === 'string' ? params.slice(0, 2048) : null,
      success: success !== false,
      error: error ? String(error).slice(0, 1000) : null,
      duration_ms: Number.isFinite(duration_ms) ? duration_ms : 0
    }, { ref: keyId });
  };

  const listLogs = async ({ limit = 100, key_id = null, model = null } = {}) => {
    const max = clampLimit(limit, 100, 500);
    const query = { order: 'desc', limit: model ? SCAN_LIMIT : max };
    if (key_id) {
      query.ref = String(key_id);
    }
    let docs = await store.find('agent_log', query);
    if (model) {
      docs = docs.filter(doc => doc.model === String(model));
    }
    return docs.slice(0, max).map(format);
  };

  return {
    createRequest,
    getRequest,
    listRequests,
    updateRequest,
    log,
    listLogs,
    REQUEST_STATUSES
  };
};
