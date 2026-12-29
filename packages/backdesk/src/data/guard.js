// Input guards of the data API (ex adminmate-express-core/src/middlewares/guard.js),
// plus a strict validation of the filters tree, which the legacy let through as is.
const qs = require('qs');
const { PERIOD_OPERATORS } = require('../dates');

const FILTER_OPERATORS = [
  'is', 'is_not', 'is_one_of', 'is_between',
  'is_before', 'is_after',
  // The periods (is_today, is_in_last_7_days, was_in_previous_month…): one list, in src/dates.js
  ...PERIOD_OPERATORS,
  'is_greater_than', 'is_less_than',
  'is_true', 'is_false',
  'is_present', 'is_blank',
  'starts_with', 'ends_with', 'contains', 'not_contains'
];
const STRING_OPERATORS = ['starts_with', 'ends_with', 'contains', 'not_contains'];
const MAX_FILTER_DEPTH = 5;
const MAX_FILTER_RULES = 100;
const MAX_FILTER_VALUE_LENGTH = 500;
const MAX_FIELD_LENGTH = 200;
// Values of an `is_one_of` filter
const MAX_FILTER_VALUES = 100;

const safeJsonParse = value => {
  try {
    return { ok: true, value: JSON.parse(value) };
  }
  catch(e) {
    return { ok: false };
  }
};

const isScalar = value => {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value);
};

// -> true when `filters` is a well formed tree:
// { operator: 'and' | 'or', list: [ { field, operator, value } | nested group ] }
// Field names can never be operators, values are scalars, the strings that end up in a
// regular expression are bounded (they are escaped by the connectors).
const isValidFilters = filters => {
  let rules = 0;

  const checkGroup = (group, depth) => {
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      return false;
    }
    if (depth > MAX_FILTER_DEPTH || !['and', 'or'].includes(group.operator) || !Array.isArray(group.list)) {
      return false;
    }
    return group.list.every(rule => {
      if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
        return false;
      }
      if (typeof rule.list !== 'undefined') {
        return checkGroup(rule, depth + 1);
      }
      rules += 1;
      if (rules > MAX_FILTER_RULES) {
        return false;
      }
      // An empty rule (a line of the query builder that is not filled yet) is ignored by the connectors
      if (Object.keys(rule).length === 0) {
        return true;
      }
      if (typeof rule.field !== 'string' || !rule.field || rule.field.length > MAX_FIELD_LENGTH) {
        return false;
      }
      if (rule.field.startsWith('$') || rule.field.includes('\0')) {
        return false;
      }
      if (!FILTER_OPERATORS.includes(rule.operator)) {
        return false;
      }
      // `is_one_of` takes a list of scalars, every other operator one scalar
      if (rule.operator === 'is_one_of') {
        const values = rule.value;
        const valid = Array.isArray(values) && values.length > 0 && values.length <= MAX_FILTER_VALUES &&
          values.every(value => isScalar(value) && value !== null && (typeof value !== 'string' || value.length <= MAX_FILTER_VALUE_LENGTH));
        return valid;
      }
      // `is_between` takes its two bounds, both included: [from, to]
      if (rule.operator === 'is_between') {
        const bounds = rule.value;
        return Array.isArray(bounds) && bounds.length === 2 &&
          bounds.every(value => ['string', 'number'].includes(typeof value) && value !== '' && String(value).length <= MAX_FILTER_VALUE_LENGTH);
      }
      if (typeof rule.value !== 'undefined' && !isScalar(rule.value)) {
        return false;
      }
      if (typeof rule.value === 'string' && rule.value.length > MAX_FILTER_VALUE_LENGTH) {
        return false;
      }
      if (STRING_OPERATORS.includes(rule.operator) && !['string', 'number'].includes(typeof rule.value)) {
        return false;
      }
      return true;
    });
  };

  return checkGroup(filters, 1);
};

// Drop the empty rules so that the connectors never see them
const cleanFilters = filters => {
  const cleanGroup = group => ({
    operator: group.operator,
    list: group.list
      .filter(rule => typeof rule.list !== 'undefined' || Object.keys(rule).length > 0)
      .map(rule => (typeof rule.list !== 'undefined' ? cleanGroup(rule) : { field: rule.field, operator: rule.operator, value: rule.value }))
  });
  return cleanGroup(filters);
};

const invalid = (res, message = 'Invalid JSON parameter') => res.status(400).json({ message });

const parseQuery = (req, res, next) => {
  const jsonHeaders = ['am-model-fields', 'am-ref-fields', 'am-inline-actions'];
  for (const header of jsonHeaders) {
    if (req.headers[header] && typeof req.headers[header] === 'string') {
      const parsed = safeJsonParse(req.headers[header]);
      if (!parsed.ok) {
        return invalid(res);
      }
      req.headers[header] = parsed.value;
    }
  }

  // Express 5 made `req.query` a getter that re-parses `req.url` on every access,
  // so direct mutation (`req.query.segment = parsed`) doesn't persist. Build a
  // plain object with the parsed values and replace `req.query` entirely.
  // The query string is parsed here, with qs, whatever the "query parser" of the host app
  // (Express 5 defaults to the simple parser, which knows nothing about `ids[]=` or
  // `order[0][0]=`), and with room for long lists of ids.
  const queryIndex = typeof req.originalUrl === 'string' ? req.originalUrl.indexOf('?') : -1;
  const parsedQuery = queryIndex === -1
    ? { ...req.query }
    : qs.parse(req.originalUrl.slice(queryIndex + 1), { arrayLimit: 1000, depth: 5, parameterLimit: 2000, allowPrototypes: false });
  for (const param of ['filters', 'segment', 'order']) {
    // `order` may be sent as JSON or as order[0][0]=field&order[0][1]=ASC
    if (param === 'order' && typeof parsedQuery[param] === 'string' && !parsedQuery[param].trim().startsWith('[')) {
      continue;
    }
    if (parsedQuery[param] && typeof parsedQuery[param] === 'string') {
      const parsed = safeJsonParse(parsedQuery[param]);
      if (!parsed.ok) {
        return invalid(res);
      }
      parsedQuery[param] = parsed.value;
    }
  }

  if (typeof parsedQuery.filters !== 'undefined' && parsedQuery.filters !== null && parsedQuery.filters !== '') {
    if (!isValidFilters(parsedQuery.filters)) {
      return invalid(res, 'Invalid filters');
    }
    parsedQuery.filters = cleanFilters(parsedQuery.filters);
  }
  else {
    delete parsedQuery.filters;
  }

  if (typeof parsedQuery.segment !== 'undefined' && parsedQuery.segment !== null && parsedQuery.segment !== '') {
    const segment = parsedQuery.segment;
    const validSegment = segment && typeof segment === 'object' && !Array.isArray(segment) &&
      typeof segment.type === 'string' && (typeof segment.data === 'string' || typeof segment.data === 'undefined');
    if (!validSegment) {
      return invalid(res, 'Invalid segment');
    }
  }
  else {
    delete parsedQuery.segment;
  }

  // A single id may come as `ids=1` instead of `ids[]=1`
  if (typeof parsedQuery.ids === 'string' && parsedQuery.ids) {
    parsedQuery.ids = [parsedQuery.ids];
  }
  // If passed, the ids parameter is an array of scalars
  if (parsedQuery.ids) {
    const validIds = Array.isArray(parsedQuery.ids) && parsedQuery.ids.every(id => typeof id === 'string' || typeof id === 'number');
    if (!validIds) {
      return res.status(403).json({ message: 'Invalid request' });
    }
  }

  Object.defineProperty(req, 'query', { value: parsedQuery, writable: true, configurable: true });
  next();
};

module.exports = {
  parseQuery,
  isValidFilters,
  cleanFilters,
  FILTER_OPERATORS
};
