// One aggregate query on a model, for the AI agents (MCP `aggregate` tool): the database does
// the work, nothing is paged. Not an HTTP handler.
//
//   aggregate('invoices', { operation: 'sum', field: 'total', group_by: 'status', filters, limit })
//   -> a number, or [{ key, value }] with `group_by` (biggest first)
const OPERATIONS = { count: 'COUNT', sum: 'SUM', avg: 'AVG', min: 'MIN', max: 'MAX' };

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const toNumber = value => {
    if (value === null || typeof value === 'undefined') {
      return 0;
    }
    const number = Number(value);
    // MIN / MAX of a date or a text stay what they are
    return Number.isFinite(number) ? fnHelper.toFixedIfNecessary(number, 2) : value;
  };

  const aggregate = async (modelName, { operation = 'count', field = null, group_by: groupBy = null, filters = null, limit = 50 } = {}) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      throw new Error('Unknown model');
    }
    if (!Object.prototype.hasOwnProperty.call(OPERATIONS, operation)) {
      throw new Error(`Unknown operation "${operation}"`);
    }
    if (operation !== 'count' && !field) {
      throw new Error(`"field" is required for "${operation}"`);
    }
    // Only the columns of the model
    if (field && !fnHelper.isValidFieldPath(currentModel, field)) {
      throw new Error(`Unknown field "${field}"`);
    }
    if (groupBy && !fnHelper.isValidFieldPath(currentModel, groupBy)) {
      throw new Error(`Unknown field "${groupBy}"`);
    }

    const Sequelize = fnHelper.getSequelizeClass(currentModel);
    const value = operation === 'count'
      ? Sequelize.fn(OPERATIONS.count, field ? fnHelper.getColumn(currentModel, field) : 1)
      : Sequelize.fn(OPERATIONS[operation], fnHelper.getColumn(currentModel, field));
    const where = fnHelper.constructQuery(currentModel, filters) || {};

    if (!groupBy) {
      const rows = await currentModel.findAll({ attributes: [[value, 'value']], where, raw: true });
      return toNumber(rows[0] ? rows[0].value : null);
    }

    const groupColumn = fnHelper.getColumn(currentModel, groupBy);
    const rows = await currentModel.findAll({
      attributes: [[groupColumn, 'key'], [value, 'value']],
      where,
      group: [groupColumn],
      order: [[value, 'DESC']],
      limit: Math.min(Math.max(parseInt(limit, 10) || 50, 1), 500),
      raw: true
    });
    return rows.map(row => ({ key: row.key, value: toNumber(row.value) }));
  };

  return aggregate;
};
