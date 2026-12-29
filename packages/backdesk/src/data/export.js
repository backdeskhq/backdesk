// CSV export (ex adminmate-express-core/src/controllers/export.js)
const { Parser } = require('json2csv');

const MAX_EXPORT_ITEMS = 10000;

// A cell that starts with = + - @ is run as a formula by spreadsheets (CSV injection).
// A negative number is not one: Postgres and MySQL give their DECIMAL as strings ("-45.50"), and
// a quote in front would turn the amount into text, which a sum then skips.
const NEGATIVE_NUMBER = /^-\d+(\.\d+)?$/;

const neutralize = value => {
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(value) && !NEGATIVE_NUMBER.test(value)) {
    return `'${value}`;
  }
  return value;
};

module.exports = (_conf, api) => {
  const fnHelper = require('./helpers')(_conf);

  const exportCSV = async (req, res) => {
    const modelName = req.params.model;
    const itemIds = req.body && req.body.data && req.body.data.ids;

    if (!Array.isArray(itemIds) || !itemIds.length) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Get corresponding items
    const itemsDB = await api.modelGetIn(modelName, itemIds.map(String).slice(0, MAX_EXPORT_ITEMS));

    if (!itemsDB || !itemsDB.length) {
      return res.status(403).json({ message: 'No item selected' });
    }

    // Every key met in the items (the first one may miss optional fields)
    const fields = [];
    itemsDB.forEach(item => {
      Object.keys(item).forEach(key => {
        if (!fields.includes(key)) {
          fields.push(key);
        }
      });
    });

    const rows = itemsDB.map(item => {
      const row = {};
      fields.forEach(field => {
        const value = item[field];
        const isPlain = value === null || typeof value !== 'object' || value instanceof Date;
        row[field] = neutralize(isPlain ? value : (typeof value.toHexString === 'function' ? value.toHexString() : JSON.stringify(value)));
      });
      return row;
    });

    const json2csv = new Parser({ fields, header: false });
    const csv = json2csv.parse(rows);

    // Add the quote-free csv header
    const finalCsv = fields.join(',') + '\n' + csv;

    res.json({
      action: 'download',
      data: finalCsv,
      filename: `export-${modelName}.csv`
    });
  };

  return {
    exportCSV
  };
};

module.exports.neutralize = neutralize;
