// A free, read-only aggregation pipeline, for the AI agents whose key allows it (MCP
// `mongo_aggregate` tool). Not an HTTP handler.
//
// What keeps it read-only: the stages and operators that write (`$out`, `$merge`) or run
// JavaScript on the server (`$function`, `$accumulator`, `$where`) are refused wherever they
// appear, sub-pipelines of `$lookup` / `$unionWith` / `$facet` included. The rows are capped and
// the query has a time limit. What it does NOT limit: the collections and the fields that are
// read (`$lookup` reaches any collection of the database).
const MAX_STAGES = 50;
const MAX_DEPTH = 30;
const FORBIDDEN = [
  '$out', '$merge', '$function', '$accumulator', '$where',
  // Server administration
  '$currentOp', '$listSessions', '$listLocalSessions', '$collStats', '$indexStats', '$planCacheStats', '$changeStream'
];

class RawQueryError extends Error {}

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const check = (value, depth = 0) => {
    if (depth > MAX_DEPTH) {
      throw new RawQueryError('The pipeline is nested too deeply');
    }
    if (Array.isArray(value)) {
      value.forEach(item => check(item, depth + 1));
      return;
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      Object.keys(value).forEach(key => {
        if (FORBIDDEN.includes(key)) {
          throw new RawQueryError(`"${key}" is not allowed: the pipeline is read-only`);
        }
        check(value[key], depth + 1);
      });
    }
  };

  // -> { rows, truncated }
  const rawQuery = async (modelName, pipeline, { maxRows = 500, timeoutMs = 10000 } = {}) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      throw new RawQueryError(`Unknown model "${modelName}"`);
    }
    if (!Array.isArray(pipeline) || pipeline.length === 0 || pipeline.length > MAX_STAGES) {
      throw new RawQueryError(`"pipeline" must be an array of 1 to ${MAX_STAGES} stages`);
    }
    pipeline.forEach(stage => {
      if (!stage || typeof stage !== 'object' || Array.isArray(stage) || Object.keys(stage).length !== 1) {
        throw new RawQueryError('Each stage is an object with one operator, such as { "$match": { … } }');
      }
    });
    check(pipeline);

    const limit = Math.min(Math.max(parseInt(maxRows, 10) || 500, 1), 5000);
    const timeout = Math.min(Math.max(parseInt(timeoutMs, 10) || 10000, 100), 60000);

    let rows;
    try {
      // One more row than the limit, to know whether the result was cut
      rows = await currentModel.aggregate(pipeline.concat([{ $limit: limit + 1 }])).option({ maxTimeMS: timeout });
    }
    catch(e) {
      throw new RawQueryError(e && e.message ? String(e.message).slice(0, 500) : 'The pipeline failed');
    }
    return { rows: rows.slice(0, limit), truncated: rows.length > limit };
  };

  rawQuery.RawQueryError = RawQueryError;
  return rawQuery;
};
