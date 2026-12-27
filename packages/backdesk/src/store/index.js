// `_backdesk` storage: one collection (MongoDB) / table (SQL) of the host database.
//
// An adapter (mongoose.js, sequelize.js, memory.js) only knows rows:
//   { id, type, ref, data, created_at, updated_at }
// and implements: init, getRow, findRows, countRows, insertRow, replaceRow, removeRow, removeRows.
// This file wraps an adapter into the public store interface described in docs/ARCHITECTURE.md
// (validation, JSON normalisation of `data`, flattening of the returned documents).
const { randomId } = require('../utils');

const TYPE_MAX = 40;
const REF_MAX = 190;
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/;
const RESERVED_KEYS = ['_id', 'created_date', 'updated_date'];

const toDate = value => {
  if (value instanceof Date) {
    return value;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toIso = value => {
  const date = toDate(value);
  return date ? date.toISOString() : null;
};

// `data` is always plain JSON (dates become ISO strings) so that every adapter returns the same thing
const cleanData = data => {
  const source = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const clean = JSON.parse(JSON.stringify(source));
  RESERVED_KEYS.forEach(key => {
    delete clean[key];
  });
  return clean;
};

const cleanRef = ref => {
  if (ref === null || typeof ref === 'undefined') {
    return null;
  }
  const value = String(ref);
  if (value.length > REF_MAX) {
    throw new Error(`Store: ref is too long (${value.length} > ${REF_MAX})`);
  }
  return value;
};

const checkType = type => {
  if (typeof type !== 'string' || !type || type.length > TYPE_MAX) {
    throw new Error('Store: invalid type');
  }
  return type;
};

const isValidId = id => typeof id === 'string' && ID_PATTERN.test(id);

const flatten = row => {
  if (!row) {
    return null;
  }
  return {
    ...(row.data || {}),
    _id: row.id,
    created_date: toIso(row.created_at),
    updated_date: toIso(row.updated_at)
  };
};

const cleanQuery = (query = {}) => {
  const clean = {};
  if (typeof query.ref !== 'undefined') {
    clean.ref = query.ref === null ? null : String(query.ref);
  }
  if (Array.isArray(query.refIn)) {
    clean.refIn = query.refIn.map(String);
  }
  if (typeof query.refPrefix === 'string' && query.refPrefix) {
    clean.refPrefix = query.refPrefix;
  }
  if (query.before) {
    clean.before = toDate(query.before);
  }
  if (query.after) {
    clean.after = toDate(query.after);
  }
  if (query.updatedAfter) {
    clean.updatedAfter = toDate(query.updatedAfter);
  }
  clean.order = query.order === 'desc' ? 'desc' : 'asc';
  const limit = parseInt(query.limit, 10);
  clean.limit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 10000) : null;
  const offset = parseInt(query.offset, 10);
  clean.offset = Number.isFinite(offset) && offset > 0 ? offset : 0;
  return clean;
};

const wrap = adapter => {
  let initPromise = null;

  const init = () => {
    if (!initPromise) {
      initPromise = Promise.resolve()
        .then(() => adapter.init())
        .catch(e => {
          // Let the next call retry (the database may not be reachable yet)
          initPromise = null;
          throw e;
        });
    }
    return initPromise;
  };

  const get = async (type, id) => {
    checkType(type);
    if (!isValidId(id)) {
      return null;
    }
    await init();
    return flatten(await adapter.getRow(type, id));
  };

  const find = async (type, query = {}) => {
    checkType(type);
    await init();
    const rows = await adapter.findRows(type, cleanQuery(query));
    return rows.map(flatten);
  };

  const findOne = async (type, query = {}) => {
    const docs = await find(type, { ...query, limit: 1 });
    return docs[0] || null;
  };

  const count = async (type, query = {}) => {
    checkType(type);
    await init();
    return adapter.countRows(type, cleanQuery(query));
  };

  const insert = async (type, data, options = {}) => {
    checkType(type);
    await init();
    const id = typeof options.id === 'undefined' ? randomId() : options.id;
    if (!isValidId(id)) {
      throw new Error('Store: invalid id');
    }
    const now = new Date();
    const row = {
      id,
      type,
      ref: cleanRef(options.ref),
      data: cleanData(data),
      created_at: now,
      updated_at: now
    };
    await adapter.insertRow(row);
    return flatten(row);
  };

  const write = async (type, id, options, buildData) => {
    checkType(type);
    if (!isValidId(id)) {
      return null;
    }
    await init();
    const current = await adapter.getRow(type, id);
    if (!current) {
      return null;
    }
    const row = {
      id,
      type,
      ref: typeof options.ref === 'undefined' ? current.ref : cleanRef(options.ref),
      data: cleanData(buildData(current.data || {})),
      created_at: current.created_at,
      // `touch: false` keeps updated_at (e.g. marking a feed entry as read is not an update)
      updated_at: options.touch === false ? current.updated_at : new Date()
    };
    await adapter.replaceRow(row);
    return flatten(row);
  };

  // Shallow merge of `patch` into the document
  const update = (type, id, patch, options = {}) => {
    return write(type, id, options, current => ({ ...current, ...cleanData(patch) }));
  };

  const replace = (type, id, data, options = {}) => {
    return write(type, id, options, () => data);
  };

  const remove = async (type, id) => {
    checkType(type);
    if (!isValidId(id)) {
      return false;
    }
    await init();
    return adapter.removeRow(type, id);
  };

  const removeWhere = async (type, query = {}) => {
    checkType(type);
    await init();
    const clean = {};
    if (typeof query.ref !== 'undefined') {
      clean.ref = query.ref === null ? null : String(query.ref);
    }
    return adapter.removeRows(type, clean);
  };

  return {
    kind: adapter.kind,
    database: adapter.database || adapter.kind,
    init,
    get,
    findOne,
    find,
    count,
    insert,
    update,
    replace,
    remove,
    removeWhere,
    isValidId
  };
};

// Pick the adapter from the ORM of the models that were passed to backdesk()
const create = ({ orm, model }) => {
  if (orm === 'mongoose') {
    return wrap(require('./mongoose')(model));
  }
  if (orm === 'sequelize') {
    return wrap(require('./sequelize')(model));
  }
  throw new Error('Store: unknown ORM');
};

const memory = () => wrap(require('./memory')());

module.exports = {
  create,
  wrap,
  memory,
  isValidId
};
