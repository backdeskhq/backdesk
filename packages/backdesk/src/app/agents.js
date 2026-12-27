// Agent keys (MCP). The token is returned once at creation; only its hash is stored.
const { str, strArray, isPlainObject } = require('../utils');

const MAX_EXPIRY_DAYS = 3650;

module.exports = ({ conf, store, auth, agentAuth }) => {
  const formatKey = (key, users) => {
    const creator = key.created_by ? users.get(key.created_by) : null;
    return {
      _id: key._id,
      name: key.name,
      models: Array.isArray(key.models) ? key.models : [],
      can_write: key.can_write === true,
      can_query: key.can_query === true,
      expires_at: key.expires_at || null,
      last_used_at: key.last_used_at || null,
      created_by: {
        firstname: creator ? creator.firstname || '' : '',
        lastname: creator ? creator.lastname || '' : ''
      },
      created_date: key.created_date
    };
  };

  const usersById = async () => {
    const map = new Map();
    (await auth.listUsers()).forEach(user => map.set(user._id, user));
    return map;
  };

  const mcpUrl = async req => {
    const base = await auth.getPublicUrl(req, { trusted: true });
    return `${base || ''}/mcp`;
  };

  const getAgents = async (req, res) => {
    const keys = await store.find('agent_key', { order: 'desc' });
    const users = await usersById();
    res.json({
      agents: keys.map(key => formatKey(key, users)),
      mcp_url: await mcpUrl(req)
    });
  };

  const postAgent = async (req, res) => {
    const input = isPlainObject(req.body && req.body.agent) ? req.body.agent : {};
    const name = str(input.name, 80);
    if (!name) {
      return res.status(400).json({ code: 'invalid_request', message: 'The agent needs a name' });
    }

    const slugs = conf.models.map(m => m.slug);
    const requested = strArray(input.models, 500);
    const models = requested.includes('*') ? ['*'] : requested.filter(slug => slugs.includes(slug));
    if (!models.length) {
      return res.status(400).json({ code: 'invalid_request', message: 'Choose at least one model (or "*")' });
    }

    // Free read-only queries (SQL or aggregation pipeline) reach the whole database: only for
    // a key that is not limited to some models
    const canQuery = input.can_query === true;
    if (canQuery && !models.includes('*')) {
      return res.status(400).json({ code: 'invalid_request', message: 'Free queries need a key with access to every model' });
    }

    let expiresAt = null;
    if (input.expires_in_days !== null && typeof input.expires_in_days !== 'undefined') {
      const days = Number(input.expires_in_days);
      if (!Number.isFinite(days) || days <= 0 || days > MAX_EXPIRY_DAYS) {
        return res.status(400).json({ code: 'invalid_request', message: 'Invalid expiration' });
      }
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    const token = agentAuth.generateToken();
    const hash = agentAuth.hashToken(token);

    const key = await store.insert('agent_key', {
      name,
      models,
      can_write: input.can_write === true,
      can_query: canQuery,
      expires_at: expiresAt,
      last_used_at: null,
      created_by: req.bd.user._id,
      token_hash: hash
    }, { ref: hash });

    res.json({
      agent: formatKey(key, await usersById()),
      token,
      mcp_url: await mcpUrl(req)
    });
  };

  // Revocation: immediate, the key is looked up on each MCP request
  const deleteAgent = async (req, res) => {
    const removed = await store.remove('agent_key', req.params.id);
    if (!removed) {
      return res.status(404).json({ code: 'not_found', message: 'Agent key not found' });
    }
    res.json({});
  };

  return {
    getAgents,
    postAgent,
    deleteAgent
  };
};
