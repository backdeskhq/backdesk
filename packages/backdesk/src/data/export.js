// CSV export (ex adminmate-express-core/src/controllers/export.js)
//
//   { data: { ids } }                                            the selected items
//   { data: { all: true, search?, filters?, segment?, fields? } }  every item of a list, as it is searched and filtered
//
// Both give the same file, of 10,000 items at most; the second one says when it had to stop there.
const guard = require('./guard');
const invoke = require('./invoke');

const MAX_EXPORT_ITEMS = 10000;
const PAGE_SIZE = 1000;

// A cell that starts with = + - @ is run as a formula by spreadsheets (CSV injection).
// A negative number is not one: Postgres and MySQL give their DECIMAL as strings ("-45.50"), and
// a quote in front would turn the amount into text, which a sum then skips.
const NEGATIVE_NUMBER = /^-\d+(\.\d+)?$/;

// One CSV line per row: texts and dates between quotes (a quote is doubled), numbers and booleans as they
// are, nothing for null and undefined. Same output as json2csv, which this replaces.
const csvCell = value => {
  if (value === null || typeof value === 'undefined') {
    return '';
  }
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? '' : `"${value.toISOString()}"`;
  }
  if (typeof value === 'string') {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return String(value);
};

const toCsv = (fields, rows) => rows.map(row => fields.map(field => csvCell(row[field])).join(',')).join('\n');

const neutralize = value => {
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(value) && !NEGATIVE_NUMBER.test(value)) {
    return `'${value}`;
  }
  return value;
};

module.exports = (_conf, api) => {
  const fnHelper = require('./helpers')(_conf);

  // The ids of every item of a list: the list itself is asked, page after page, with the search, the
  // filters and the segment of the request. -> { ids, truncated } or { error: [status, body] }
  const listIds = async (req, modelName, currentModel, params) => {
    const query = { rows: PAGE_SIZE };
    if (typeof params.search === 'string' && params.search.trim()) {
      query.search = params.search.trim().slice(0, 200);
    }
    if (typeof params.filters !== 'undefined' && params.filters !== null) {
      if (!guard.isValidFilters(params.filters)) {
        return { error: [400, { message: 'Invalid filters' }] };
      }
      query.filters = guard.cleanFilters(params.filters);
    }
    if (typeof params.segment === 'string' && params.segment && params.segment !== 'all') {
      const allowed = req.modelPermData && Array.isArray(req.modelPermData.can_use_segments) ? req.modelPermData.can_use_segments : [];
      if (!allowed.includes('*') && !allowed.includes(params.segment)) {
        return { error: [403, { code: 'not_authorized', message: 'Not authorized' }] };
      }
      query.segment = { type: 'code', data: params.segment };
    }

    // The columns of the list decide which references the search goes through: the same ones here
    const headers = { 'am-ref-fields': req.headers['am-ref-fields'] || {} };
    if (Array.isArray(params.fields) && params.fields.length) {
      headers['am-model-fields'] = params.fields.filter(field => typeof field === 'string').slice(0, 200);
    }

    const primaryKeys = api.getModelPrimaryKeys(currentModel);
    const idOf = item => (primaryKeys.length > 1 ? item.amCompositeId : item[primaryKeys[0]]);
    const ids = [];
    let total = 0;
    for (let page = 1; ids.length < MAX_EXPORT_ITEMS; page++) {
      const response = await invoke(api.modelGetAll, { params: { model: modelName }, query: { ...query, page }, headers });
      if (response.status >= 400 || !response.body || !Array.isArray(response.body.data)) {
        return { error: [response.status >= 400 ? response.status : 500, response.body || { message: 'An error occured' }] };
      }
      total = response.body.count || 0;
      response.body.data.forEach(item => ids.push(String(idOf(item))));
      if (response.body.data.length < PAGE_SIZE) {
        break;
      }
    }
    return { ids: ids.slice(0, MAX_EXPORT_ITEMS), truncated: total > MAX_EXPORT_ITEMS };
  };

  const exportCSV = async (req, res) => {
    const modelName = req.params.model;
    const params = (req.body && req.body.data) || {};
    let itemIds = params.ids;
    let truncated = false;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    if (params.all === true) {
      const listed = await listIds(req, modelName, currentModel, params);
      if (listed.error) {
        return res.status(listed.error[0]).json(listed.error[1]);
      }
      itemIds = listed.ids;
      truncated = listed.truncated;
    }

    if (!Array.isArray(itemIds) || !itemIds.length) {
      return res.status(403).json({ message: params.all === true ? 'No item selected' : 'Invalid request' });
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

    const csv = toCsv(fields, rows);

    // Add the quote-free csv header
    const finalCsv = fields.join(',') + '\n' + csv;

    res.json({
      action: 'download',
      data: finalCsv,
      filename: `export-${modelName}.csv`,
      // How many items are in the file, and whether the list had more than the file can hold
      count: rows.length,
      truncated
    });
  };

  return {
    exportCSV
  };
};

module.exports.neutralize = neutralize;
