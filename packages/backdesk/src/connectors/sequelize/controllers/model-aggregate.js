// One aggregate query on a model, for the AI agents (MCP `aggregate` tool): the database does
// the work, nothing is paged. Not an HTTP handler.
//
//   aggregate('invoices', { operation: 'sum', field: 'total', group_by: 'status', filters, limit })
//   -> a number, or [{ key, value }] with `group_by` (biggest first)
const OPERATIONS = { count: 'COUNT', sum: 'SUM', avg: 'AVG', min: 'MIN', max: 'MAX' };
const NUMERIC = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i;
const TEXT_TYPES = ['STRING', 'TEXT', 'CHAR', 'CITEXT', 'ENUM', 'UUID'];

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  // What the driver gives back -> a JSON value. Postgres and MySQL give DECIMAL and BIGINT as strings
  // and dates as Date objects; SQLite gives numbers and texts.
  const toResult = (value, operation, isText) => {
    if (value === null || typeof value === 'undefined') {
      // No row: a count or a sum is 0, a minimum, a maximum or an average does not exist
      return operation === 'count' || operation === 'sum' ? 0 : null;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    // MIN / MAX of a text column stay what they are ("01000" is not 1000)
    if (typeof value === 'number' || (typeof value === 'string' && !isText && NUMERIC.test(value))) {
      // 15 significant digits: drops the float noise (0.1 + 0.2), keeps the small values (0.00125)
      return Number(Number(value).toPrecision(15));
    }
    return value;
  };

  const isTextColumn = (model, field) => {
    const attribute = model.rawAttributes && model.rawAttributes[field];
    return !!(attribute && attribute.type && TEXT_TYPES.includes(attribute.type.key));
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
    const isText = operation !== 'count' && isTextColumn(currentModel, field);

    if (!groupBy) {
      const rows = await currentModel.findAll({ attributes: [[value, 'value']], where, raw: true });
      return toResult(rows[0] ? rows[0].value : null, operation, isText);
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
    return rows.map(row => ({ key: row.key, value: toResult(row.value, operation, isText) }));
  };

  return aggregate;
};
