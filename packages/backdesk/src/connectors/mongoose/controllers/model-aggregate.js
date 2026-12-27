// One aggregate query on a model, for the AI agents (MCP `aggregate` tool): the database does
// the work, nothing is paged. Not an HTTP handler.
//
//   aggregate('invoices', { operation: 'sum', field: 'total', group_by: 'status', filters, limit })
//   -> a number, or [{ key, value }] with `group_by` (biggest first)
const OPERATIONS = ['count', 'sum', 'avg', 'min', 'max'];

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const toNumber = value => {
    if (value === null || typeof value === 'undefined') {
      return 0;
    }
    return typeof value === 'number' ? fnHelper.toFixedIfNecessary(value, 2) : value;
  };

  const aggregate = async (modelName, { operation = 'count', field = null, group_by: groupBy = null, filters = null, limit = 50 } = {}) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      throw new Error('Unknown model');
    }
    if (!OPERATIONS.includes(operation)) {
      throw new Error(`Unknown operation "${operation}"`);
    }
    if (operation !== 'count' && !field) {
      throw new Error(`"field" is required for "${operation}"`);
    }
    // Only the paths of the schema: a field name never becomes an operator
    if (field && !fnHelper.isValidFieldPath(currentModel, field)) {
      throw new Error(`Unknown field "${field}"`);
    }
    if (groupBy && !fnHelper.isValidFieldPath(currentModel, groupBy)) {
      throw new Error(`Unknown field "${groupBy}"`);
    }

    const match = (filters && fnHelper.constructQuery(filters)) || {};
    const accumulator = operation === 'count' ? { $sum: 1 } : { [`$${operation}`]: `$${field}` };
    const pipeline = [{ $match: match }];
    // Counting the records that have a value for the field
    if (operation === 'count' && field) {
      pipeline.push({ $match: { [field]: { $ne: null } } });
    }
    pipeline.push({ $group: { _id: groupBy ? `$${groupBy}` : null, value: accumulator } });

    if (!groupBy) {
      const rows = await currentModel.aggregate(pipeline);
      return toNumber(rows[0] ? rows[0].value : null);
    }

    pipeline.push({ $sort: { value: -1 } });
    pipeline.push({ $limit: Math.min(Math.max(parseInt(limit, 10) || 50, 1), 500) });
    const rows = await currentModel.aggregate(pipeline);
    return rows.map(row => ({ key: row._id, value: toNumber(row.value) }));
  };

  return aggregate;
};
