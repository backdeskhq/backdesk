// Access to the fields of a model: shared by the configuration (src/app/declared.js), the
// connectors and the data API.
//
// Every field has one level, from the most open to the most closed:
//
//   write    shown and edited (the default)
//   read     shown, never written from the panel
//   reveal   masked; an admin can read the value of one record after confirming who they are
//   masked   shown as "••••••": the panel knows the field exists and whether it is filled, never its value
//   hidden   does not exist outside the host app: not described, not read, not written
//
// From `reveal` down, the value never leaves the database with the records: it is not sent, not
// exported, not searched, not sorted on, and a filter on it or a write is refused.
// The levels are decided once at boot and kept on the model configuration (`modelConfig.fieldAccess`).
const _ = require('lodash');

const LEVELS = ['write', 'read', 'reveal', 'masked', 'hidden'];

// What a record holds instead of a masked value
const MASK = 'masked';

// Words that name a secret, compared with the words of a field name ("reset_token", "passwordHash")
const SENSITIVE_WORDS = ['password', 'passwd', 'pwd', 'secret', 'token', 'hash', 'salt'];
// Found anywhere in a word ("passwordhash", "userpassword")
const SENSITIVE_PARTS = ['password', 'passwd'];
// Found in the whole name, without its separators ("api_key", "privateKey")
const SENSITIVE_NAMES = ['apikey', 'privatekey'];
// A secret is a text or bytes: "has_password" (boolean) or "token_count" (number) are not one
const SENSITIVE_TYPES = ['String', 'Buffer', 'BLOB'];

// "passwordHash" / "reset_token" / "auth.apiKey" -> ['password', 'hash'] / ['reset', 'token'] / ['auth', 'api', 'key']
const words = path => {
  return String(path)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
};

const hasSensitiveName = path => {
  const list = words(path);
  if (list.some(word => SENSITIVE_WORDS.includes(word) || SENSITIVE_PARTS.some(part => word.includes(part)))) {
    return true;
  }
  const joined = list.join('');
  return SENSITIVE_NAMES.some(name => joined.includes(name));
};

// A property of a model (as the connectors describe it) that looks like a secret
const looksSensitive = property => {
  if (!property || !SENSITIVE_TYPES.includes(property.type) || property.enum || property.ref || property.refPath) {
    return false;
  }
  return hasSensitiveName(property.path);
};

// "profile" covers "profile" and "profile.secret"
const covers = (parent, path) => {
  return path === parent || path.startsWith(`${parent}.`);
};

const isIn = (paths, path) => {
  return typeof path === 'string' && paths.some(parent => covers(parent, path));
};

// Access of a model: built from { path: level }, the fields left at `write` are not listed
const createAccess = (levels = {}) => {
  const pathsAt = wanted => Object.keys(levels).filter(path => wanted.includes(levels[path]));
  return {
    levels,
    hidden: pathsAt(['hidden']),
    // Shown without their value
    masked: pathsAt(['masked', 'reveal']),
    // Never part of a query (filter, search, sort, aggregate) nor of an export
    unreadable: pathsAt(['hidden', 'masked', 'reveal']),
    unwritable: pathsAt(['hidden', 'masked', 'reveal', 'read'])
  };
};

const NO_ACCESS = createAccess();

// What the configuration decided for a model
const accessOf = modelConfig => {
  return modelConfig && modelConfig.fieldAccess ? modelConfig.fieldAccess : NO_ACCESS;
};

// Level of a path: its own, or the one of the object it is in
const levelOf = (access, path) => {
  const parent = Object.keys(access.levels)
    .filter(name => covers(name, path))
    .sort((a, b) => b.length - a.length)[0];
  return parent ? access.levels[parent] : 'write';
};

const isHidden = (access, path) => isIn(access.hidden, path);
const isUnreadable = (access, path) => isIn(access.unreadable, path);

// The first key of a written body that may not be written, or null. A key touches a path when it
// is the path, inside it, or one of its parents (writing the whole "profile" replaces "profile.secret")
const findUnwritable = (access, data) => {
  const paths = access.unwritable;
  if (!paths.length) {
    return null;
  }
  const key = Object.keys(data || {}).find(name => {
    return paths.some(path => covers(path, name) || path.startsWith(`${name}.`));
  });
  return typeof key === 'undefined' ? null : key;
};

// The first field of a filters tree that cannot be queried, or null
const findUnreadableFilterField = (access, filters) => {
  if (!access.unreadable.length || !filters || typeof filters !== 'object' || !Array.isArray(filters.list)) {
    return null;
  }
  for (const rule of filters.list) {
    if (rule && typeof rule === 'object') {
      if (Array.isArray(rule.list)) {
        const nested = findUnreadableFilterField(access, rule);
        if (nested !== null) {
          return nested;
        }
      }
      else if (isUnreadable(access, rule.field)) {
        return rule.field;
      }
    }
  }
  return null;
};

// Replaces the masked values of a fetched record: { type: 'masked' } when there is a value,
// nothing changed when the field is empty or was not fetched. Mutates and returns the record.
const maskRecord = (access, record) => {
  access.masked.forEach(path => {
    const value = _.get(record, path);
    if (typeof value !== 'undefined' && value !== null && value !== '') {
      _.set(record, path, { type: MASK });
    }
  });
  return record;
};

module.exports = {
  LEVELS,
  MASK,
  looksSensitive,
  hasSensitiveName,
  covers,
  createAccess,
  accessOf,
  levelOf,
  isHidden,
  isUnreadable,
  findUnwritable,
  findUnreadableFilterField,
  maskRecord
};
