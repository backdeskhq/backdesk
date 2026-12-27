// Minimal MCP server (Streamable HTTP transport, stateless, JSON responses only).
// Spec: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports
const pjson = require('../../package.json');
const brand = require('../brand');

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const DEFAULT_PROTOCOL_VERSION = '2025-06-18';
const MAX_BATCH_SIZE = 50;

const JSONRPC_ERRORS = {
  PARSE: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  SERVER: -32000
};

const rpcError = (id, code, message, data) => {
  const error = { code, message };
  if (typeof data !== 'undefined') {
    error.data = data;
  }
  return { jsonrpc: '2.0', id: typeof id === 'undefined' ? null : id, error };
};

const rpcResult = (id, result) => ({ jsonrpc: '2.0', id, result });

module.exports = (_conf, agentAuth, tools) => {
  const instructions = [
    `${brand.name} MCP server. Records are READ-ONLY.`,
    'Use list_models then describe_model to discover fields before querying.',
    'Business actions (run_action) are queued for human approval unless auto-approved; poll get_action_request for the outcome.'
  ].join(' ');

  const handleMessage = async (message, agent) => {
    if (!message || typeof message !== 'object' || Array.isArray(message)) {
      return rpcError(null, JSONRPC_ERRORS.INVALID_REQUEST, 'Invalid request');
    }

    const { id, method, params } = message;
    const isNotification = typeof id === 'undefined' || id === null;

    if (message.jsonrpc !== '2.0' || typeof method !== 'string') {
      return isNotification ? null : rpcError(id, JSONRPC_ERRORS.INVALID_REQUEST, 'Invalid request');
    }

    // Notifications never get a response
    if (method.startsWith('notifications/')) {
      return null;
    }

    if (isNotification) {
      return null;
    }

    const safeParams = params && typeof params === 'object' ? params : {};

    switch (method) {
      case 'initialize': {
        const requested = safeParams.protocolVersion;
        const protocolVersion = PROTOCOL_VERSIONS.includes(requested) ? requested : DEFAULT_PROTOCOL_VERSION;
        return rpcResult(id, {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false }
          },
          serverInfo: {
            name: brand.mcpServerName,
            version: pjson.version
          },
          instructions
        });
      }

      case 'ping': {
        return rpcResult(id, {});
      }

      case 'tools/list': {
        return rpcResult(id, { tools: tools.list() });
      }

      case 'tools/call': {
        if (typeof safeParams.name !== 'string' || !safeParams.name) {
          return rpcError(id, JSONRPC_ERRORS.INVALID_PARAMS, 'Missing tool name');
        }
        try {
          const result = await tools.call(safeParams.name, safeParams.arguments || {}, agent);
          return rpcResult(id, result);
        }
        catch(e) {
          if (e && e.code === 'unknown_tool') {
            return rpcError(id, JSONRPC_ERRORS.INVALID_PARAMS, e.message);
          }
          return rpcError(id, JSONRPC_ERRORS.SERVER, e && e.message ? e.message : 'Server error');
        }
      }

      case 'resources/list': {
        return rpcResult(id, { resources: [] });
      }

      case 'prompts/list': {
        return rpcResult(id, { prompts: [] });
      }

      default: {
        return rpcError(id, JSONRPC_ERRORS.METHOD_NOT_FOUND, `Method not found: ${method}`);
      }
    }
  };

  const unauthorized = (res, reason) => {
    res.set('WWW-Authenticate', `Bearer realm="${brand.mcpRealm}"`);
    return res.status(401).json({ error: 'unauthorized', reason });
  };

  const post = async (req, res) => {
    const auth = await agentAuth.authenticate(req);
    if (!auth.ok) {
      return unauthorized(res, auth.reason);
    }

    const body = req.body;
    if (typeof body === 'undefined' || body === null) {
      return res.status(400).json(rpcError(null, JSONRPC_ERRORS.INVALID_REQUEST, 'Empty body'));
    }

    const messages = Array.isArray(body) ? body : [body];
    if (!messages.length) {
      return res.status(400).json(rpcError(null, JSONRPC_ERRORS.INVALID_REQUEST, 'Empty batch'));
    }
    if (messages.length > MAX_BATCH_SIZE) {
      return res.status(400).json(rpcError(null, JSONRPC_ERRORS.INVALID_REQUEST, 'Batch too large'));
    }

    const responses = [];
    for (const message of messages) {
      const response = await handleMessage(message, auth.agent);
      if (response) {
        responses.push(response);
      }
    }

    if (!responses.length) {
      return res.status(202).end();
    }

    res.set('Content-Type', 'application/json');
    res.status(200).json(Array.isArray(body) ? responses : responses[0]);
  };

  const get = (req, res) => {
    res.set('Allow', 'POST, DELETE');
    res.status(405).json({ error: 'method_not_allowed', message: 'This MCP server does not support server-initiated streams' });
  };

  const del = (req, res) => {
    res.status(200).json({});
  };

  // express.json() parse errors -> JSON-RPC parse error
  const parseErrorHandler = (err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json(rpcError(null, JSONRPC_ERRORS.PARSE, 'Parse error'));
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json(rpcError(null, JSONRPC_ERRORS.INVALID_REQUEST, 'Request too large'));
    }
    next(err);
  };

  return {
    post,
    get,
    del,
    parseErrorHandler,
    handleMessage
  };
};
