// Blocks of a dashboard, or of the overview page of a model, as the host app declares them:
//
//   { type: 'number',    title, query }                 a number
//   { type: 'objective', title, query, target }         a number compared to a target
//   { type: 'pie',       title, query }                 [{ key, value }]
//   { type: 'ranking',   title, query }                 [{ key, value, model?, id? }]
//   { type: 'line' | 'bar', title, query, timeframes? } [{ key, value }], or several series per key
//   { type: 'map',       title, query }                 [{ lat, lng, value? }], on a world map
//   { type: 'list',      title, model, filters? }       records of a model (no query: it is the list)
//   { type: 'fields',    title, fields }                fields of the record (overview pages only)
//
// `query` is a function of the host app: the query is free, only the shape of what it returns is
// checked. It receives `{ user, timeframe, record }`. Every block takes `w`, `h`, `x`, `y`
// (optional, see `layoutBlocks`), a `description`, and `currency` / `cents` to show amounts.
// A chart with `refresh: <seconds>` is live: the UI runs its query again at that pace.
// A chart with `cache: <seconds>` keeps its result that long, for everybody who looks at it.
// In the overview of a model, a `list` can be about the record: the value "{record.id}" in its
// filters is replaced by the id of the record that is displayed.
const guard = require('../data/guard');
const { str, strArray, isPlainObject, sha256 } = require('../utils');

const GRID_COLUMNS = 12;
const MAX_BLOCKS = 300;
const MAX_FIELDS = 100;
const MAX_ROWS = 1000;
const TIMEFRAMES = ['day', 'week', 'month', 'year'];
// A live chart runs its query again and again: not more often than this
const MIN_REFRESH_SECONDS = 5;
const MAX_REFRESH_SECONDS = 24 * 60 * 60;
const MAX_CACHE_SECONDS = 24 * 60 * 60;

// Public type -> the chart type the UI draws
const CHART_TYPES = {
  number: 'single_value',
  objective: 'objective',
  pie: 'pie',
  ranking: 'ranking',
  line: 'line',
  bar: 'bar',
  map: 'map_point'
};

// Same id in every environment and at every boot
const stableId = (...parts) => sha256(parts.join('|')).slice(0, 32);

// Layout ---------------------------------------------------------------------------------

// Size of a block when the host app gives none
const DEFAULT_SIZES = {
  number: { w: 3, h: 4 },
  objective: { w: 3, h: 4 },
  pie: { w: 4, h: 9 },
  line: { w: 8, h: 9 },
  bar: { w: 8, h: 9 },
  ranking: { w: 6, h: 10 },
  map: { w: 12, h: 10 },
  list: { w: 12, h: 10 }
};

const defaultSize = block => {
  if (block.type === 'fields') {
    return { w: 6, h: Math.max(4, 2 + (block.fieldsCount || 1) * 2) };
  }
  return DEFAULT_SIZES[block.type] || { w: 6, h: 8 };
};

const isCoordinate = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;

// Position is optional: a block without `x` / `y` goes next to the previous one, on a grid of 12
// columns, and starts a new row when it does not fit. Blocks placed by hand keep their position,
// the others flow below them.
const layoutBlocks = blocks => {
  const sized = blocks.map(block => {
    const size = defaultSize(block);
    const w = isCoordinate(block.w) && block.w >= 1 ? Math.min(Math.round(block.w), GRID_COLUMNS) : size.w;
    const h = isCoordinate(block.h) && block.h >= 1 ? Math.round(block.h) : size.h;
    return { ...block, w, h };
  });

  let rowY = 0;
  sized.filter(block => isCoordinate(block.x) && isCoordinate(block.y)).forEach(block => {
    rowY = Math.max(rowY, block.y + block.h);
  });
  let cursorX = 0;
  let rowHeight = 0;

  return sized.map(block => {
    if (isCoordinate(block.x) && isCoordinate(block.y)) {
      return { ...block, x: Math.min(Math.round(block.x), GRID_COLUMNS - block.w), y: Math.round(block.y) };
    }
    if (cursorX + block.w > GRID_COLUMNS) {
      cursorX = 0;
      rowY += rowHeight;
      rowHeight = 0;
    }
    const placed = { ...block, x: cursorX, y: rowY };
    cursorX += block.w;
    rowHeight = Math.max(rowHeight, block.h);
    return placed;
  });
};

// Reading the configuration --------------------------------------------------------------

// -> { items, queries }
//   items:   the grid items sent to the UI (plain JSON, no function)
//   queries: [{ id, type, query }] kept on the server
// `target` = { section: 'dashboard' | 'model_overview', sectionId, key, where, fieldPaths? }.
// Never throws: what is wrong is reported with `warn` and skipped.
const readBlocks = (conf, input, target, warn) => {
  const items = [];
  const children = [];
  const queries = [];
  if (!Array.isArray(input)) {
    warn(`${target.where} must be an array of blocks, ignored`);
    return { items, queries };
  }
  const modelExists = slug => conf.models.some(m => m.slug === slug);

  input.slice(0, MAX_BLOCKS).forEach((block, index) => {
    const where = `${target.where}[${index}]`;
    if (!isPlainObject(block)) {
      warn(`${where}: a block is an object { type, title, … }, ignored`);
      return;
    }
    const id = stableId('block', target.section, target.key, index);
    const title = str(block.title, 200);
    if (!title) {
      warn(`${where}: a block needs a "title", ignored`);
      return;
    }
    const base = {
      _id: id,
      parent_id: null,
      section: target.section,
      section_id: target.sectionId,
      publicType: block.type,
      x: block.x,
      y: block.y,
      w: block.w,
      h: block.h
    };
    const description = str(block.description, 300);

    // Fields of the record
    if (block.type === 'fields') {
      if (!target.fieldPaths) {
        warn(`${where}: "fields" blocks only exist in the overview of a model, ignored`);
        return;
      }
      const fields = strArray(block.fields, MAX_FIELDS).filter(name => {
        if (target.fieldPaths.includes(name)) {
          return true;
        }
        warn(`${where}: unknown field "${name}", ignored`);
        return false;
      });
      if (fields.length === 0) {
        warn(`${where}: a "fields" block needs at least one known field, ignored`);
        return;
      }
      items.push({ ...base, type: 'wrapper', data: { title, description }, fieldsCount: fields.length });
      fields.forEach((name, fieldIndex) => {
        children.push({
          _id: stableId('block', target.section, target.key, index, name),
          parent_id: id,
          section: target.section,
          section_id: target.sectionId,
          type: 'field',
          data: { field_name: name },
          x: 0,
          y: fieldIndex * 2,
          w: GRID_COLUMNS,
          h: 2
        });
      });
      return;
    }

    // Records of a model
    if (block.type === 'list') {
      if (typeof block.model !== 'string' || !modelExists(block.model)) {
        warn(`${where}: unknown model "${str(block.model, 100)}", ignored`);
        return;
      }
      let filters = null;
      if (typeof block.filters !== 'undefined' && block.filters !== null) {
        if (!guard.isValidFilters(block.filters)) {
          warn(`${where}: invalid "filters" ({ operator: 'and' | 'or', list: [{ field, operator, value }] }), ignored`);
          return;
        }
        filters = guard.cleanFilters(block.filters);
      }
      items.push({ ...base, type: 'datalist', data: { title, description, datalist_model: block.model, filters } });
      return;
    }

    // Charts
    const chartType = Object.prototype.hasOwnProperty.call(CHART_TYPES, block.type) ? CHART_TYPES[block.type] : null;
    if (!chartType) {
      warn(`${where}: unknown type "${str(block.type, 50)}" (${Object.keys(CHART_TYPES).concat(['list', 'fields']).join(', ')}), ignored`);
      return;
    }
    if (typeof block.query !== 'function') {
      warn(`${where}: a "${block.type}" block needs a "query" function, ignored`);
      return;
    }

    const data = { title, description, chart_type: chartType };
    if (typeof block.currency === 'string' && block.currency) {
      data.chart_currency = { currency_code: str(block.currency, 10).toUpperCase(), amounts_in_cents: block.cents === true };
    }
    // Live chart: the query runs again every `refresh` seconds while the page is visible
    if (typeof block.refresh !== 'undefined' && block.refresh !== null && block.refresh !== false) {
      const seconds = Number(block.refresh);
      if (!Number.isFinite(seconds) || seconds <= 0) {
        warn(`${where}: "refresh" is a number of seconds, ignored (the chart is not live)`);
      }
      else {
        if (seconds < MIN_REFRESH_SECONDS) {
          warn(`${where}: "refresh" cannot be under ${MIN_REFRESH_SECONDS} seconds, set to ${MIN_REFRESH_SECONDS}`);
        }
        data.chart_refresh = Math.min(Math.max(Math.round(seconds), MIN_REFRESH_SECONDS), MAX_REFRESH_SECONDS);
      }
    }
    if (block.type === 'objective') {
      const targetValue = Number(block.target);
      if (!Number.isFinite(targetValue) || targetValue <= 0) {
        warn(`${where}: an "objective" block needs a "target" (a positive number), ignored`);
        return;
      }
      data.chart_objective = targetValue;
    }
    if (block.type === 'line' || block.type === 'bar') {
      // `timeframes: true` shows the day / week / month / year selector; the query receives the choice
      data.chart_show_timeframe_selector = block.timeframes === true;
      data.chart_timeframe = TIMEFRAMES.includes(block.timeframe) ? block.timeframe : 'month';
    }
    if (block.type === 'map') {
      data.chart_map_zone = 'world';
    }

    // Shared cache: the query runs once for everybody during that time. Not for a query whose
    // result depends on who asks.
    let cacheSeconds = 0;
    if (typeof block.cache !== 'undefined' && block.cache !== null && block.cache !== false) {
      const seconds = Number(block.cache);
      if (!Number.isFinite(seconds) || seconds <= 0) {
        warn(`${where}: "cache" is a number of seconds, ignored (the chart is not cached)`);
      }
      else {
        cacheSeconds = Math.min(seconds, MAX_CACHE_SECONDS);
      }
    }

    items.push({ ...base, type: 'chart', data });
    queries.push({ id, type: block.type, query: block.query, defaultTimeframe: data.chart_timeframe || null, cacheSeconds });
  });

  const placed = layoutBlocks(items.map(item => ({ ...item, type: item.publicType, gridType: item.type })))
    .map(({ publicType, gridType, fieldsCount, ...item }) => ({ ...item, type: gridType }));

  return { items: placed.concat(children), queries };
};

// What a query returned -> what the UI draws ----------------------------------------------

class ResultError extends Error {}

const toNumber = (value, what) => {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (number === null || typeof number === 'undefined') {
    return 0;
  }
  if (typeof number !== 'number' || !Number.isFinite(number)) {
    throw new ResultError(`${what} must be a number`);
  }
  return number;
};

const toRows = value => {
  // { paid: 12, pending: 3 } is read as [{ key: 'paid', value: 12 }, …]
  if (isPlainObject(value)) {
    return Object.keys(value).map(key => ({ key, value: value[key] }));
  }
  if (!Array.isArray(value)) {
    throw new ResultError('the query must return an array');
  }
  if (value.length > MAX_ROWS) {
    throw new ResultError(`the query returned more than ${MAX_ROWS} rows`);
  }
  return value;
};

const toKey = (row, index) => {
  if (!isPlainObject(row)) {
    throw new ResultError(`row ${index} must be an object`);
  }
  const key = row.key instanceof Date ? row.key.toISOString().slice(0, 10) : row.key;
  if (typeof key !== 'string' && typeof key !== 'number') {
    throw new ResultError(`row ${index} needs a "key" (text, number or date)`);
  }
  return String(key).slice(0, 200);
};

// -> the `chart` object of the answer. Throws a ResultError that says what is expected.
const formatResult = (type, value) => {
  if (type === 'number' || type === 'objective') {
    return { data: toNumber(value, 'the query') };
  }

  if (type === 'pie') {
    return {
      data: toRows(value).map((row, index) => ({ key: toKey(row, index), value: toNumber(row.value, `"value" of row ${index}`) }))
    };
  }

  if (type === 'ranking') {
    return {
      data: toRows(value).map((row, index) => {
        const item = { key: toKey(row, index), value: toNumber(row.value, `"value" of row ${index}`) };
        // Optional link to a record
        if (typeof row.model === 'string' && (typeof row.id === 'string' || typeof row.id === 'number')) {
          item.item_model = row.model;
          item.item_id = String(row.id);
        }
        return item;
      })
    };
  }

  if (type === 'line' || type === 'bar') {
    const rows = toRows(value);
    const series = [];
    const data = rows.map((row, index) => {
      const point = { key: toKey(row, index) };
      Object.keys(row).filter(name => name !== 'key').forEach(name => {
        point[name] = toNumber(row[name], `"${name}" of row ${index}`);
        if (!series.includes(name)) {
          series.push(name);
        }
      });
      return point;
    });
    if (rows.length > 0 && series.length === 0) {
      throw new ResultError('each row needs a "key" and at least one number, such as { key: "2026-01", value: 12 }');
    }
    return {
      config: {
        xaxis: [{ dataKey: 'key' }],
        yaxis: series.slice(0, 6).map(name => ({ dataKey: name, name: name === 'value' ? undefined : name }))
      },
      data
    };
  }

  if (type === 'map') {
    return {
      data: toRows(value).map((row, index) => {
        if (!isPlainObject(row)) {
          throw new ResultError(`row ${index} must be an object { lat, lng, value }`);
        }
        const lat = toNumber(row.lat, `"lat" of row ${index}`);
        const lng = toNumber(row.lng, `"lng" of row ${index}`);
        const count = typeof row.value === 'undefined' ? 1 : toNumber(row.value, `"value" of row ${index}`);
        return { coords: [lat, lng], count };
      })
    };
  }

  throw new ResultError(`unknown block type "${type}"`);
};

// What each type expects, for the error messages and the documentation
const EXPECTED = {
  number: 'a number',
  objective: 'a number',
  pie: '[{ key, value }]',
  ranking: '[{ key, value, model?, id? }]',
  line: '[{ key, value }] (or several numbers per row, one series each)',
  bar: '[{ key, value }] (or several numbers per row, one series each)',
  map: '[{ lat, lng, value? }]'
};

module.exports = {
  readBlocks,
  layoutBlocks,
  formatResult,
  stableId,
  ResultError,
  EXPECTED,
  TIMEFRAMES
};
