// Agent key authentication for the MCP endpoint.
// A key is an opaque random token (`bd_agent_…`). Only its SHA-256 is stored
// (type `agent_key`, ref = hash): it is looked up on each request, so a revocation is
// immediate and nothing is ever asked to an external API.
const brand = require('../brand');
const { sha256, randomToken, safeEqual } = require('../utils');

const LAST_USED_REFRESH = 60 * 1000;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{30,120}$/;

module.exports = ({ store }) => {
  const generateToken = () => `${brand.agentTokenPrefix}${randomToken(32)}`;

  const hashToken = token => sha256(token);

  const isExpired = key => !!key.expires_at && new Date(key.expires_at).getTime() <= Date.now();

  const authenticate = async req => {
    const header = (req.headers && req.headers.authorization) || '';
    const match = typeof header === 'string' ? header.match(/^Bearer\s+(.+)$/i) : null;
    if (!match) {
      return { ok: false, reason: 'missing_token' };
    }

    const token = match[1].trim();
    if (!token.startsWith(brand.agentTokenPrefix) || !TOKEN_PATTERN.test(token)) {
      return { ok: false, reason: 'invalid_token' };
    }

    const hash = hashToken(token);
    const key = await store.findOne('agent_key', { ref: hash });
    if (!key || !safeEqual(String(key.token_hash || ''), hash)) {
      return { ok: false, reason: 'invalid_token' };
    }

    if (isExpired(key)) {
      return { ok: false, reason: 'expired_token' };
    }

    // At most one write a minute
    const lastUsed = key.last_used_at ? new Date(key.last_used_at).getTime() : 0;
    if (Date.now() - lastUsed > LAST_USED_REFRESH) {
      store.update('agent_key', key._id, { last_used_at: new Date().toISOString() }, { touch: false }).catch(() => {});
    }

    const models = Array.isArray(key.models) ? key.models.map(String) : [];

    return {
      ok: true,
      agent: {
        key_id: key._id,
        name: key.name ? String(key.name) : 'Agent',
        can_write: key.can_write === true,
        // Free read-only queries on the whole database
        can_query: key.can_query === true && models.includes('*'),
        permData: {
          role: 'agent',
          authorized_models: models
        }
      }
    };
  };

  const canAccessModel = (agent, modelSlug) => {
    const list = agent.permData.authorized_models;
    return !!modelSlug && (list.includes('*') || list.includes(modelSlug));
  };

  // Records are read-only for agents. `can_write` lets a key propose business actions
  // (which still go through the human approval unless the action is `approval: 'none'`).
  const getModelPerm = (agent, modelSlug) => {
    return {
      model: modelSlug,
      can_create: false,
      can_update: [],
      can_delete: false,
      can_use_actions: agent.can_write ? ['*'] : [],
      can_use_segments: ['*']
    };
  };

  const isAllowed = (list, code) => Array.isArray(list) && (list.includes('*') || list.includes(code));

  return {
    generateToken,
    hashToken,
    isExpired,
    authenticate,
    canAccessModel,
    getModelPerm,
    isAllowed
  };
};
