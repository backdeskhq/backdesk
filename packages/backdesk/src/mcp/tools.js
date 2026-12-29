// MCP tools exposed to AI agents. Records are read-only; business actions go through
// the human approval workflow (unless the developer sets `approval: 'none'`).
const invoke = require('../data/invoke');
const guard = require('../data/guard');
const blocks = require('../app/blocks');
const brand = require('../brand');

const MAX_ROWS = 100;
const MAX_PARAMS_LENGTH = 2048;
// Free queries: rows and size of what goes back to the agent
const RAW_MAX_ROWS = 500;
const RAW_MAX_BYTES = 400 * 1024;

class ToolError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

const FILTERS_SCHEMA = {
  type: 'object',
  description: 'Structured filters. { operator: "and"|"or", list: [ { field, operator, value } | nested group ] }. Operators: is, is_not, is_one_of (value: an array), is_between (value: [from, to], both included), is_before, is_after, is_today, was_yesterday, is_in_last_7_days, is_in_last_30_days, is_in_current_week, is_in_current_month, is_in_current_year, was_in_previous_week, was_in_previous_month, was_in_previous_year, is_greater_than, is_less_than, is_true, is_false, is_present, is_blank, starts_with, ends_with, contains, not_contains.',
  properties: {
    operator: { type: 'string', enum: ['and', 'or'] },
    list: { type: 'array', items: { type: 'object' } }
  },
  required: ['operator', 'list'],
  additionalProperties: false
};

module.exports = (_conf, api, agentAuth, actionsCtrl, audit) => {
  // Filters come from the agent: same strict validation as the HTTP API
  const cleanFilters = filters => {
    if (!guard.isValidFilters(filters)) {
      throw new ToolError('invalid_params', 'Invalid "filters"');
    }
    return guard.cleanFilters(filters);
  };

  const truncate = value => {
    let str;
    try {
      str = JSON.stringify(value);
    }
    catch(e) {
      str = String(value);
    }
    return str && str.length > MAX_PARAMS_LENGTH ? `${str.slice(0, MAX_PARAMS_LENGTH)}…` : str;
  };

  const requireModel = (agent, modelSlug) => {
    if (!modelSlug || typeof modelSlug !== 'string') {
      throw new ToolError('invalid_params', 'Parameter "model" is required');
    }
    const modelConfig = _conf.models.find(m => m.slug === modelSlug && !!m.model);
    if (!modelConfig) {
      throw new ToolError('unknown_model', `Unknown model "${modelSlug}"`);
    }
    if (!agentAuth.canAccessModel(agent, modelSlug)) {
      throw new ToolError('not_authorized', `This agent is not allowed to access the model "${modelSlug}"`);
    }
    return modelConfig;
  };

  // The queries of the charts are written by the developers and may read any model: they are
  // only offered to a key that is not limited to some models
  const requireCharts = agent => {
    if (!agent.permData.authorized_models.includes('*')) {
      throw new ToolError('not_authorized', 'The charts need an agent key with access to every model');
    }
  };

  const listCharts = () => {
    const charts = [];
    _conf.dashboards.forEach(dashboard => {
      dashboard.queries.forEach(entry => {
        const block = dashboard.blocks.find(item => item._id === entry.id);
        charts.push({ id: entry.id, dashboard: dashboard.name, title: block ? block.data.title : '', type: entry.type, returns: blocks.EXPECTED[entry.type] });
      });
    });
    return charts;
  };

  // Free queries reach the whole database: the key must say so (never the default)
  const requireFreeQueries = agent => {
    if (agent.can_query !== true) {
      throw new ToolError('not_authorized', 'This agent key does not allow free queries. Use query_records, aggregate or the charts.');
    }
  };

  // Rows of a free query -> plain JSON, cut when it is too big for an answer
  const serializeRows = result => {
    let rows = JSON.parse(JSON.stringify(result.rows, (key, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (value && value.type === 'Buffer' && Array.isArray(value.data)) {
        return '<binary>';
      }
      return value;
    }));
    let truncated = result.truncated;
    while (rows.length > 1 && JSON.stringify(rows).length > RAW_MAX_BYTES) {
      rows = rows.slice(0, Math.ceil(rows.length / 2));
      truncated = true;
    }
    const answer = { rows, count: rows.length, truncated };
    if (truncated) {
      answer.note = 'The result was cut: aggregate in the query, or add a LIMIT / $limit.';
    }
    return answer;
  };

  const runFreeQuery = async run => {
    try {
      return serializeRows(await run());
    }
    catch(e) {
      if (e instanceof api.rawQuery.RawQueryError) {
        throw new ToolError('query_failed', e.message);
      }
      throw e;
    }
  };

  const storageOf = modelConfig => (typeof api.getModelStorage === 'function' ? api.getModelStorage(modelConfig.model) : {});

  const serializeActions = (modelConfig) => (modelConfig.actions || []).map(action => ({
    code: action.code,
    label: action.label,
    approval: action.approval === 'none' ? 'none' : 'required'
  }));

  const serializeSegments = modelConfig => (modelConfig.segments || []).map(segment => ({
    code: segment.code,
    label: segment.label
  }));

  const serializeRelationships = modelConfig => {
    const relationships = api.getModelRelationships(modelConfig.model) || [];
    return relationships.map(rel => ({
      model_slug: rel.model_slug,
      slug: rel.slug,
      ref_field: rel.ref_field
    }));
  };

  const getProperties = modelConfig => {
    return (api.getModelProperties(modelConfig.model) || []).map(property => {
      const clean = { path: property.path, type: property.type };
      // An agent never gets the value of a masked field, revealable or not
      if (property.access) {
        clean.access = property.access === 'reveal' ? 'masked' : property.access;
      }
      if (property.required) {
        clean.required = true;
      }
      if (property.enum) {
        clean.enum = property.enum;
      }
      if (property.ref) {
        clean.ref = property.ref;
      }
      if (property.refPath) {
        clean.refPath = property.refPath;
      }
      return clean;
    });
  };

  const assertOk = (response, defaultMessage) => {
    if (!response || response.status >= 400) {
      const message = response && response.body && (response.body.message || response.body.code);
      throw new ToolError('request_failed', message || defaultMessage);
    }
    return response.body || {};
  };

  // JSON has no date and no ObjectId: { "$date": "…" } and { "$oid": "…" } in a pipeline become one
  const revive = (value, ObjectId) => {
    if (Array.isArray(value)) {
      return value.map(item => revive(item, ObjectId));
    }
    if (value && typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length === 1 && keys[0] === '$date' && typeof value.$date === 'string') {
        const date = new Date(value.$date);
        if (Number.isNaN(date.getTime())) {
          throw new ToolError('invalid_params', `Invalid date "${value.$date}"`);
        }
        return date;
      }
      if (keys.length === 1 && keys[0] === '$oid' && typeof value.$oid === 'string') {
        if (!ObjectId || !/^[a-f0-9]{24}$/i.test(value.$oid)) {
          throw new ToolError('invalid_params', `Invalid id "${value.$oid}"`);
        }
        return new ObjectId(value.$oid);
      }
      const result = {};
      keys.forEach(key => {
        result[key] = revive(value[key], ObjectId);
      });
      return result;
    }
    return value;
  };

  // One free query tool, the one of the database of the app
  const freeQueryTools = typeof api.rawQuery !== 'function' ? [] : (_conf.orm === 'mongoose' ? [
    {
      name: 'mongo_aggregate',
      description: `Run your own read-only aggregation pipeline on the collection of a model: $match, $group, $lookup to other collections, $unwind, $sort… list_models gives the collections ("collection"). Stages that write or run JavaScript ($out, $merge, $function, $where) are refused. At most ${RAW_MAX_ROWS} documents come back: group in the pipeline. In a $match, write a date as { "$date": "2026-01-31T00:00:00Z" } and an id as { "$oid": "…" }. Needs a key that allows free queries.`,
      inputSchema: {
        type: 'object',
        properties: {
          model: { type: 'string', description: 'Model slug: the collection the pipeline starts from' },
          pipeline: { type: 'array', items: { type: 'object' }, description: 'Aggregation stages' }
        },
        required: ['model', 'pipeline'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        requireFreeQueries(agent);
        const modelConfig = requireModel(agent, args.model);
        // The ObjectId class of the models (the ORM is never required here)
        const ObjectId = modelConfig.model.base && modelConfig.model.base.Types ? modelConfig.model.base.Types.ObjectId : null;
        return runFreeQuery(() => api.rawQuery(args.model, revive(args.pipeline, ObjectId), { maxRows: RAW_MAX_ROWS }));
      }
    },
  ] : [
    {
      name: 'sql_query',
      description: `Run your own read-only SQL query on the database (${_conf.database}): joins, GROUP BY, window functions, anything a SELECT can do. One statement, starting with SELECT or WITH, no ";". list_models and describe_model give the tables ("table") and the columns ("columns" when a column is not named like its field). At most ${RAW_MAX_ROWS} rows come back: aggregate in the query, and put a LIMIT next to an ORDER BY. Needs a key that allows free queries.`,
      inputSchema: {
        type: 'object',
        properties: { sql: { type: 'string', description: 'A single SELECT statement' } },
        required: ['sql'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        requireFreeQueries(agent);
        return runFreeQuery(() => api.rawQuery(args.sql, { maxRows: RAW_MAX_ROWS }));
      }
    },
  ]);

  const tools = [
    {
      name: 'list_models',
      description: 'List the data models this agent can access, with their business actions and segments.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      handler: async (args, { agent }) => {
        const models = _conf.models
          .filter(m => !!m.model && agentAuth.canAccessModel(agent, m.slug))
          .map(m => ({
            slug: m.slug,
            realname: api.getModelRealname(m.model),
            // The table or the collection, for the free queries
            ...storageOf(m),
            actions: serializeActions(m),
            segments: serializeSegments(m)
          }));
        return { models };
      }
    },
    {
      name: 'describe_model',
      description: 'Describe a model: fields (path, type, enum, ref), relationships, segments and actions.',
      inputSchema: {
        type: 'object',
        properties: { model: { type: 'string', description: 'Model slug (see list_models)' } },
        required: ['model'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        const modelConfig = requireModel(agent, args.model);
        const primaryKeys = api.getModelPrimaryKeys(modelConfig.model);
        return {
          slug: modelConfig.slug,
          realname: api.getModelRealname(modelConfig.model),
          ...storageOf(modelConfig),
          idField: primaryKeys.length > 1 ? 'amCompositeId' : primaryKeys[0],
          properties: getProperties(modelConfig),
          relationships: serializeRelationships(modelConfig),
          segments: serializeSegments(modelConfig),
          actions: serializeActions(modelConfig)
        };
      }
    },
    {
      name: 'query_records',
      description: 'Query records of a model with optional structured filters, segment, full-text search, field projection, pagination and ordering. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          model: { type: 'string' },
          filters: FILTERS_SCHEMA,
          segment: { type: 'string', description: 'Segment code (see describe_model)' },
          search: { type: 'string', description: 'Full-text search on string fields' },
          fields: { type: 'array', items: { type: 'string' }, description: 'Fields to return (default: all top-level fields)' },
          page: { type: 'integer', minimum: 1, default: 1 },
          rows: { type: 'integer', minimum: 1, maximum: MAX_ROWS, default: 25 },
          order: {
            type: 'array',
            description: 'Ordering, e.g. [["createdAt","DESC"]]',
            items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 }
          }
        },
        required: ['model'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        const modelConfig = requireModel(agent, args.model);
        const modelPerm = agentAuth.getModelPerm(agent, args.model);

        const page = Math.max(parseInt(args.page, 10) || 1, 1);
        const rows = Math.min(Math.max(parseInt(args.rows, 10) || 25, 1), MAX_ROWS);

        const query = { page, rows };

        if (args.search && typeof args.search === 'string') {
          query.search = args.search;
        }
        if (args.filters && typeof args.filters === 'object') {
          query.filters = cleanFilters(args.filters);
        }
        if (args.segment) {
          const segment = (modelConfig.segments || []).find(s => s.code === args.segment);
          if (!segment) {
            throw new ToolError('unknown_segment', `Unknown segment "${args.segment}"`);
          }
          if (!agentAuth.isAllowed(modelPerm.can_use_segments, args.segment)) {
            throw new ToolError('not_authorized', `This agent is not allowed to use the segment "${args.segment}"`);
          }
          query.segment = { type: 'code', data: args.segment };
        }
        if (Array.isArray(args.order) && args.order.length) {
          query.order = args.order.map(oc => [String(oc[0]), String(oc[1] || 'ASC').toUpperCase()]);
        }

        const headers = { 'am-ref-fields': {} };
        if (Array.isArray(args.fields) && args.fields.length) {
          headers['am-model-fields'] = args.fields.map(String);
        }

        const response = await invoke(api.modelGetAll, {
          params: { model: args.model },
          query,
          headers
        });
        const body = assertOk(response, 'Query failed');

        return {
          list: body.data || [],
          count: typeof body.count === 'number' ? body.count : null,
          page,
          rows,
          pages: body.pagination ? body.pagination.count : null
        };
      }
    },
    {
      name: 'get_record',
      description: 'Get a single record by id. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          model: { type: 'string' },
          id: { type: 'string' },
          fields: { type: 'array', items: { type: 'string' } }
        },
        required: ['model', 'id'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        requireModel(agent, args.model);
        if (!args.id || typeof args.id !== 'string') {
          throw new ToolError('invalid_params', 'Parameter "id" is required');
        }

        const headers = { 'am-ref-fields': {} };
        if (Array.isArray(args.fields) && args.fields.length) {
          headers['am-model-fields'] = args.fields.map(String);
        }

        const response = await invoke(api.modelGetOne, {
          params: { model: args.model, id: args.id },
          query: {},
          headers
        });
        const body = assertOk(response, 'Record not found');
        return { item: body.data || null };
      }
    },
    {
      name: 'aggregate',
      description: 'Count, sum, average, min or max of the records of a model, in ONE database query: use it instead of paging through records. With "group_by", one row per value of that field, biggest first. Use "filters" for a period (is_after / is_before on a date field). Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          model: { type: 'string' },
          operation: { type: 'string', enum: ['count', 'sum', 'avg', 'min', 'max'], description: 'Defaults to count' },
          field: { type: 'string', description: 'The field to sum, average… (required unless the operation is count)' },
          group_by: { type: 'string', description: 'A field of the model: one result per value' },
          filters: FILTERS_SCHEMA,
          limit: { type: 'integer', minimum: 1, maximum: 500, description: 'Number of groups, 50 by default' }
        },
        required: ['model'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        requireModel(agent, args.model);
        const options = {
          operation: typeof args.operation === 'string' ? args.operation : 'count',
          field: typeof args.field === 'string' ? args.field : null,
          group_by: typeof args.group_by === 'string' ? args.group_by : null,
          filters: args.filters ? cleanFilters(args.filters) : null,
          limit: args.limit
        };
        let result;
        try {
          result = await api.modelAggregate(args.model, options);
        }
        catch(e) {
          throw new ToolError('invalid_params', e && e.message ? String(e.message).slice(0, 300) : 'Aggregation failed');
        }
        return { operation: options.operation, field: options.field, group_by: options.group_by, result };
      }
    },
    ...freeQueryTools,
    {
      name: 'list_charts',
      description: 'List the charts of the dashboards. Each one is a query written by the developers of the app: use them for totals, breakdowns and trends instead of counting records yourself. Needs a key with access to every model.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      handler: async (args, { agent }) => {
        requireCharts(agent);
        return { charts: listCharts() };
      }
    },
    {
      name: 'run_chart',
      description: 'Run a chart of a dashboard (see list_charts) and get its numbers. Read-only.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'The id given by list_charts' },
          timeframe: { type: 'string', enum: blocks.TIMEFRAMES, description: 'line / bar charts with a period selector' }
        },
        required: ['id'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        requireCharts(agent);
        const entry = typeof args.id === 'string' ? _conf.queries.get(args.id) : null;
        if (!entry || !entry.dashboard) {
          throw new ToolError('invalid_params', 'Unknown chart: call list_charts for the ids');
        }
        let value;
        try {
          value = await entry.query({
            user: null,
            agent: { key_id: agent.key_id, name: agent.name },
            timeframe: blocks.TIMEFRAMES.includes(args.timeframe) ? args.timeframe : entry.defaultTimeframe,
            record: null
          });
        }
        catch(e) {
          console.error(`${brand.logPrefix} The query of the chart ${entry.id} failed:`, e && e.stack ? e.stack : e);
          throw new ToolError('query_failed', 'The query of this chart failed');
        }
        try {
          return { type: entry.type, chart: blocks.formatResult(entry.type, value) };
        }
        catch(e) {
          throw new ToolError('query_failed', 'This chart returned something unexpected');
        }
      }
    },
    {
      name: 'run_action',
      description: 'Propose a business action on one or more records. Unless the action is auto-approved, it is queued for human approval in the admin panel and the returned request_id can be polled with get_action_request.',
      inputSchema: {
        type: 'object',
        properties: {
          model: { type: 'string' },
          action_code: { type: 'string' },
          item_ids: { type: 'array', items: { type: 'string' }, minItems: 1 },
          data: { type: 'object', description: 'Optional form data required by the action' }
        },
        required: ['model', 'action_code', 'item_ids'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        const modelConfig = requireModel(agent, args.model);
        const modelPerm = agentAuth.getModelPerm(agent, args.model);

        if (!args.action_code || typeof args.action_code !== 'string') {
          throw new ToolError('invalid_params', 'Parameter "action_code" is required');
        }
        if (!Array.isArray(args.item_ids) || !args.item_ids.length) {
          throw new ToolError('invalid_params', 'Parameter "item_ids" must be a non-empty array');
        }

        const action = (modelConfig.actions || []).find(a => a.code === args.action_code);
        if (!action || typeof action.handler !== 'function') {
          throw new ToolError('unknown_action', `Unknown action "${args.action_code}"`);
        }
        if (!agentAuth.isAllowed(modelPerm.can_use_actions, args.action_code)) {
          throw new ToolError('not_authorized', `This agent is not allowed to run the action "${args.action_code}"`);
        }

        const itemIds = args.item_ids.map(String);
        const data = args.data && typeof args.data === 'object' ? args.data : {};

        if (action.approval === 'none') {
          const whereClause = api.getModelWhereClause(modelConfig.model, itemIds);
          const execution = await actionsCtrl.executeAction(args.model, args.action_code, {
            ids: itemIds,
            data,
            whereClause,
            agent: { key_id: agent.key_id, name: agent.name, request_id: null }
          });
          if (!execution.ok) {
            throw new ToolError('action_failed', (execution.json && execution.json.message) || 'Action failed');
          }
          // Audit trail: an auto-approved action run by an agent
          await audit.safeWrite({
            type: 'action',
            model_slug: args.model,
            item_ids: itemIds,
            action_code: args.action_code,
            user_id: null,
            agent: { key_id: agent.key_id, name: agent.name }
          });
          return { status: 'executed', result: execution.json };
        }

        if (!api.agentStore) {
          throw new ToolError('approvals_not_supported', 'This connector does not support agent approvals');
        }

        const request = await api.agentStore.createRequest({
          model: args.model,
          action_code: args.action_code,
          action_label: action.label,
          item_ids: itemIds,
          data,
          agent: { key_id: agent.key_id, name: agent.name }
        });

        return {
          status: 'pending',
          request_id: String(request._id),
          message: `The action is waiting for a human approval in ${brand.name}. Poll get_action_request to know the outcome.`
        };
      }
    },
    {
      name: 'get_action_request',
      description: 'Get the status of an action request created with run_action (pending, approved, rejected, executed, failed).',
      inputSchema: {
        type: 'object',
        properties: { request_id: { type: 'string' } },
        required: ['request_id'],
        additionalProperties: false
      },
      handler: async (args, { agent }) => {
        if (!api.agentStore) {
          throw new ToolError('approvals_not_supported', 'This connector does not support agent approvals');
        }
        const request = await api.agentStore.getRequest(String(args.request_id));
        if (!request || !request.agent || request.agent.key_id !== agent.key_id) {
          throw new ToolError('not_found', 'Request not found');
        }
        return { request };
      }
    }
  ];

  const list = () => tools.map(tool => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema
  }));

  const validateArgs = (tool, args) => {
    const schema = tool.inputSchema;
    const required = schema.required || [];
    for (const key of required) {
      if (typeof args[key] === 'undefined' || args[key] === null) {
        throw new ToolError('invalid_params', `Missing required parameter "${key}"`);
      }
    }
    const allowed = Object.keys(schema.properties || {});
    for (const key of Object.keys(args)) {
      if (!allowed.includes(key)) {
        throw new ToolError('invalid_params', `Unknown parameter "${key}"`);
      }
    }
  };

  const call = async (name, args, agent) => {
    const tool = tools.find(t => t.name === name);
    const startedAt = Date.now();
    const safeArgs = args && typeof args === 'object' && !Array.isArray(args) ? args : {};

    const log = (success, error) => {
      if (!api.agentStore || typeof api.agentStore.log !== 'function') {
        return Promise.resolve();
      }
      return Promise.resolve()
        .then(() => api.agentStore.log({
          agent: { key_id: agent.key_id, name: agent.name },
          tool: name,
          model: typeof safeArgs.model === 'string' ? safeArgs.model : null,
          params: truncate(safeArgs),
          success,
          error: error || null,
          duration_ms: Date.now() - startedAt
        }))
        .catch(() => {});
    };

    if (!tool) {
      throw new ToolError('unknown_tool', `Unknown tool "${name}"`);
    }

    try {
      validateArgs(tool, safeArgs);
      const result = await tool.handler(safeArgs, { agent });
      await log(true);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      };
    }
    catch(e) {
      const code = e instanceof ToolError ? e.code : 'server_error';
      const message = e && e.message ? e.message : 'Unexpected error';
      await log(false, `${code}: ${message}`);
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: code, message }, null, 2) }],
        isError: true
      };
    }
  };

  return {
    list,
    call,
    ToolError
  };
};
