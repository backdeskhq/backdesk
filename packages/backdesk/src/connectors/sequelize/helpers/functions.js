const _ = require('lodash');
const dayjs = require('../../../dates');

const compositeHelper = require('./composite');
const pjson = require('../../../../package.json');
const fields = require('../../../fields');

// The ORM is NEVER required here: it is reached through the models given by the host app
// (model.sequelize and model.sequelize.constructor), so that there is one copy of Sequelize in the process.

const sequelizeDatatypes = {
  'STRING': 'String',
  'CHAR': 'String',
  'TEXT': 'String',
  'CITEXT': 'String',
  'UUID': 'String',
  'UUIDV1': 'String',
  'UUIDV4': 'String',
  'ENUM': 'String',
  'INTEGER': 'Number',
  'BIGINT': 'Number',
  'FLOAT': 'Number',
  'REAL': 'Number',
  'DOUBLE': 'Number',
  'DOUBLE PRECISION': 'Number',
  'DECIMAL': 'Number',
  'NUMBER': 'Number',
  'SMALLINT': 'Number',
  'MEDIUMINT': 'Number',
  'TINYINT': 'Number',
  'TIME': 'Time',
  'DATE': 'Date',
  'DATEONLY': 'DateOnly',
  'BOOLEAN': 'Boolean',
  'JSON': 'JSON',
  'JSONB': 'JSON'
};

// Types whose empty string means "blank" (an ENUM or a UUID cannot be compared to '' on PostgreSQL)
const TEXT_TYPE_KEYS = ['STRING', 'CHAR', 'TEXT', 'CITEXT'];

const DATABASES = {
  postgres: 'postgresql',
  mysql: 'mysql',
  mariadb: 'mariadb',
  sqlite: 'sqlite',
  mssql: 'mssql'
};

const FILTER_OPERATORS = [
  'is', 'is_not', 'is_one_of', 'is_between',
  'is_true', 'is_false',
  'is_present', 'is_blank',
  'starts_with', 'ends_with', 'contains', 'not_contains',
  'is_greater_than', 'is_less_than',
  'is_before', 'is_after',
  ...dayjs.PERIOD_OPERATORS
];

// "2024-03-05", "2024-03-05T12:00", "2024-03-05 12:00:00.000Z", "2024-03-05T12:00:00+02:00"
const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

const MAX_ROWS_PER_PAGE = 1000;
const MAX_FILTERS_DEPTH = 5;
const MAX_FILTERS_RULES = 200;
const MAX_ORDER_FIELDS = 5;
const MAX_SEARCH_WORDS = 5;
const MAX_SEARCH_LENGTH = 200;
// Referenced items a search goes through, per reference shown in the list
const MAX_REFERENCE_MATCHES = 500;

// A request that cannot be turned into a query (unknown field, unknown operator, invalid value)
class QueryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'QueryError';
    this.isQueryError = true;
  }
}

module.exports = _conf => {
  const models = () => (Array.isArray(_conf.models) ? _conf.models : []);

  // Sequelize --------------------------------------------------------------------------

  // The Sequelize class of the host app (Op, fn, col, where, cast, literal)
  const getSequelizeClass = model => model.sequelize.constructor;

  const getOp = model => getSequelizeClass(model).Op;

  const getSequelizeDialect = connection => {
    if (connection && typeof connection.getDialect === 'function') {
      return connection.getDialect();
    }
    return connection && connection.options ? connection.options.dialect : '';
  };

  const isMySQL = connection => {
    return ['mysql', 'mariadb'].includes(getSequelizeDialect(connection));
  };

  const isPostgres = connection => {
    return getSequelizeDialect(connection) === 'postgres';
  };

  const isSQLite = connection => {
    return getSequelizeDialect(connection) === 'sqlite';
  };

  const isMSSQL = connection => {
    return getSequelizeDialect(connection) === 'mssql';
  };

  // Models -----------------------------------------------------------------------------

  const getModel = modelCode => {
    if (!modelCode || typeof modelCode !== 'string') {
      return null;
    }

    return models().find(m => m.slug === modelCode) || null;
  };

  const getModelObject = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel || !currentModel.model) {
      return null;
    }

    return currentModel.model;
  };

  const getModelActions = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.actions || [];
  };

  const getModelSegment = (modelCode, segmentCode) => {
    const currentModel = getModel(modelCode);
    if (!currentModel || !currentModel.segments || currentModel.segments.length === 0) {
      return null;
    }

    return currentModel.segments.find(s => s.code === segmentCode) || null;
  };

  // The where clause of a segment: an object (or a getter), or a function receiving the model
  const getSegmentQuery = (segment, model) => {
    if (!segment) {
      return null;
    }
    const query = typeof segment.query === 'function' ? segment.query(model) : segment.query;
    return query || null;
  };

  // Slug of a model in the configuration
  const getModelSlug = model => {
    const match = models().find(mc => mc.model === model) ||
      models().find(mc => !!mc.model && mc.model.name === model.name && mc.model.tableName === model.tableName);
    return match ? match.slug : null;
  };

  // Return real sequelize model name (/= table name)
  const getModelRealname = model => {
    return model.name;
  };

  // Every attribute the model declares, the hidden ones included
  const getAllAttributes = model => {
    if (!model) {
      return {};
    }
    if (typeof model.getAttributes === 'function') {
      return model.getAttributes() || {};
    }
    return model.rawAttributes || {};
  };

  const getAllAttributeNames = model => Object.keys(getAllAttributes(model));

  // The access levels of the fields of a model, decided at boot (src/fields.js, src/app/declared.js)
  const getFieldAccess = model => {
    const match = models().find(mc => mc.model === model) ||
      models().find(mc => !!mc.model && !!model && mc.model.name === model.name && mc.model.tableName === model.tableName);
    return fields.accessOf(match);
  };

  // The attributes of the model without the hidden ones: for the rest of the code they do not exist
  // (not described, not fetched, not filtered on, not sorted on, not written)
  const getAttributes = model => {
    const attributes = getAllAttributes(model);
    const access = getFieldAccess(model);
    if (!access.hidden.length) {
      return attributes;
    }
    const visible = {};
    Object.keys(attributes).forEach(key => {
      if (!fields.isHidden(access, key)) {
        visible[key] = attributes[key];
      }
    });
    return visible;
  };

  // The attributes whose value may leave the database: neither hidden nor masked
  const getReadableAttributeNames = model => {
    const access = getFieldAccess(model);
    return Object.keys(getAttributes(model)).filter(key => !fields.isUnreadable(access, key));
  };

  // Replaces the masked values of a fetched item by { type: 'masked' }
  const maskRecord = (model, item) => {
    return fields.maskRecord(getFieldAccess(model), item);
  };

  // The attributes the model itself keeps out of its queries (the `attributes` of its default scope)
  const getUnselectedFields = model => {
    const scope = model && model.options && model.options.defaultScope;
    const scoped = scope && typeof scope === 'object' ? scope.attributes : null;
    const names = Object.keys(getAllAttributes(model));
    if (Array.isArray(scoped)) {
      // A list of attributes: the others are left out
      const kept = scoped.map(entry => (Array.isArray(entry) ? entry[1] : entry)).filter(entry => typeof entry === 'string');
      return names.filter(name => !kept.includes(name));
    }
    if (scoped && Array.isArray(scoped.exclude)) {
      return names.filter(name => scoped.exclude.includes(name));
    }
    return [];
  };

  // The dates Sequelize writes itself (`timestamps`, `paranoid`): createdAt, updatedAt, deletedAt, under
  // the names the model gives them. Nobody types them: read-only unless the configuration says otherwise.
  const getManagedFields = model => {
    const options = (model && model.options) || {};
    if (options.timestamps === false) {
      return [];
    }
    const names = Object.keys(getAllAttributes(model));
    const nameOf = (option, fallback) => (typeof options[option] === 'string' ? options[option] : fallback);
    const managed = [];
    if (options.createdAt !== false) {
      managed.push(nameOf('createdAt', 'createdAt'));
    }
    if (options.updatedAt !== false) {
      managed.push(nameOf('updatedAt', 'updatedAt'));
    }
    if (options.paranoid === true && options.deletedAt !== false) {
      managed.push(nameOf('deletedAt', 'deletedAt'));
    }
    return managed.filter(name => names.includes(name));
  };

  // "INTEGER", "STRING", "DATEONLY", "VIRTUAL"...
  const getTypeKey = attribute => {
    if (!attribute || !attribute.type) {
      return '';
    }
    if (typeof attribute.type === 'string') {
      return attribute.type.toUpperCase();
    }
    if (attribute.type.key) {
      return attribute.type.key;
    }
    if (attribute.type.constructor && attribute.type.constructor.key) {
      return attribute.type.constructor.key;
    }
    return '';
  };

  // All the attributes of the model, the virtual ones included (they can be fetched, not queried)
  const getAttributeNames = model => {
    return Object.keys(getAttributes(model));
  };

  // The attributes stored in a column whose value may be read: the only ones allowed in a filter, a
  // search, a sort or an aggregate (a query on a masked field would give its value away)
  const getColumnNames = model => {
    const attributes = getAttributes(model);
    const access = getFieldAccess(model);
    return Object.keys(attributes).filter(key => getTypeKey(attributes[key]) !== 'VIRTUAL' && !fields.isUnreadable(access, key));
  };

  const isValidAttribute = (model, path) => {
    return typeof path === 'string' && !!path && getAttributeNames(model).includes(path);
  };

  // Check that a user provided field name is a column of the model
  const isValidFieldPath = (model, path) => {
    return typeof path === 'string' && !!path && getColumnNames(model).includes(path);
  };

  // Column of an attribute, qualified by the alias Sequelize gives to the main table of a select (the model name).
  // Only to be called with a whitelisted attribute (isValidFieldPath)
  const getColumn = (model, attribute) => {
    const attributes = getAttributes(model);
    const field = attributes[attribute] && attributes[attribute].field ? attributes[attribute].field : attribute;
    return getSequelizeClass(model).col(`${model.name}.${field}`);
  };

  const getModelPrimaryKeys = model => {
    const modelObject = typeof model === 'string' ? getModelObject(model) : model;
    if (!modelObject) {
      return [];
    }
    if (Array.isArray(modelObject.primaryKeyAttributes) && modelObject.primaryKeyAttributes.length) {
      return modelObject.primaryKeyAttributes;
    }
    else if (getAttributes(modelObject).id) {
      return ['id'];
    }
    return [];
  };

  const getModelIdField = model => {
    const primaryKeys = getModelPrimaryKeys(model);
    return primaryKeys.length > 1 ? compositeHelper.ID_FIELD : primaryKeys[0];
  };

  const getModelWhereClause = (model, idsArray) => {
    const modelObject = typeof model === 'string' ? getModelObject(model) : model;
    const primaryKeys = getModelPrimaryKeys(modelObject);

    // A whole number as primary key: only whole numbers are looked up. MySQL would read the text
    // "3abc" as 3 and return the item 3.
    if (primaryKeys.length === 1) {
      const attribute = getAttributes(modelObject)[primaryKeys[0]];
      const typeKey = attribute && attribute.type && attribute.type.key;
      if (['INTEGER', 'BIGINT', 'SMALLINT', 'MEDIUMINT', 'TINYINT'].includes(typeKey)) {
        const ids = (Array.isArray(idsArray) ? idsArray : [idsArray])
          .filter(id => (typeof id === 'number' && Number.isInteger(id)) || (typeof id === 'string' && /^-?\d{1,19}$/.test(id.trim())));
        return compositeHelper.getSequelizeWhereClause(primaryKeys, ids, getOp(modelObject));
      }
    }

    return compositeHelper.getSequelizeWhereClause(primaryKeys, idsArray, getOp(modelObject));
  };

  // Real name of the model referenced by an attribute (a BelongsTo association, or a `references` option)
  const getReferencedModelName = (model, key, attribute) => {
    const association = _.values(model.associations || {})
      .find(ass => ass.associationType === 'BelongsTo' && ass.foreignKey === key);
    if (association && association.target) {
      return getModelRealname(association.target);
    }

    if (attribute.references && attribute.references.model) {
      const reference = attribute.references.model;
      const tableName = typeof reference === 'string' ? reference : (reference.tableName || reference.name);
      if (!tableName) {
        return null;
      }
      // The reference is a table name: the app works with the model names
      const match = models().find(mc => !!mc.model && mc.model.tableName === tableName) ||
        models().find(mc => !!mc.model && mc.model.name === tableName);
      return match ? getModelRealname(match.model) : tableName;
    }

    return null;
  };

  const isSerializableDefault = value => {
    return value === null || ['string', 'number', 'boolean'].includes(typeof value) ||
      Array.isArray(value) || _.isPlainObject(value);
  };

  const getModelProperties = model => {
    const modelFields = [];
    const modelProps = getAttributes(model);
    const primaryKeys = getModelPrimaryKeys(model);
    const access = getFieldAccess(model);

    Object.keys(modelProps).forEach(key => {
      const type = getTypeKey(modelProps[key]);

      const property = {
        path: key,
        type: sequelizeDatatypes[type] ? sequelizeDatatypes[type] : type
      };

      // A PostgreSQL array: a list of tags when it holds text, edited as JSON otherwise
      if (type === 'ARRAY') {
        const element = sequelizeDatatypes[getTypeKey({ type: modelProps[key].type.type })];
        property.type = element === 'String' ? 'ArrayOfString' : (element === 'Number' ? 'ArrayOfNumber' : 'Array');
      }

      // 'read', 'reveal' or 'masked': left out when the field is shown and edited
      const level = fields.levelOf(access, key);
      if (level !== 'write') {
        property.access = level;
      }

      // A long text (TEXT column): edited in a box of several lines
      if (type === 'TEXT') {
        property.multiline = true;
      }

      // Required option (a value the database generates is not asked for)
      const isGenerated = modelProps[key].autoIncrement === true || typeof modelProps[key].defaultValue !== 'undefined';
      if (modelProps[key].allowNull === false && !isGenerated) {
        property.required = true;
      }

      // Default value option (functions and Sequelize objects such as NOW or UUIDV4 are computed by the ORM)
      if (typeof modelProps[key].defaultValue !== 'undefined' && isSerializableDefault(modelProps[key].defaultValue)) {
        property.default = modelProps[key].defaultValue;
      }

      // Ref option
      const ref = getReferencedModelName(model, key, modelProps[key]);
      if (ref) {
        property.ref = ref;
      }

      // Enum option
      if (type === 'ENUM') {
        property.enum = modelProps[key].values || (modelProps[key].type && modelProps[key].type.values) || [];
      }

      // Primary key first
      if (key === 'id' || (primaryKeys.length === 1 && primaryKeys[0] === key)) {
        modelFields.unshift(property);
      }
      else {
        modelFields.push(property);
      }
    });

    return modelFields;
  };

  const getModelAssociations = model => {
    // Get current model sequelize realname
    const currentModelRealName = getModelRealname(model);

    if (!currentModelRealName) {
      return [];
    }

    // List all the models that reference the current model
    const associationsList = [];
    models()
      .filter(mc => !!mc.model && getModelRealname(mc.model) !== currentModelRealName)
      .forEach(mc => {
        const modelProperties = getModelProperties(mc.model);
        if (modelProperties && modelProperties.length) {
          modelProperties.forEach(mp => {
            if (mp.ref === currentModelRealName) {
              associationsList.push({
                model: mc.model,
                model_slug: mc.slug,
                slug: `${mc.slug}_${mp.path}`,
                ref_field: mp.path
              });
            }
          });
        }
      });

    return associationsList;
  };

  // Request ----------------------------------------------------------------------------

  // The AM-* headers and the filters / segment parameters are parsed by the router: a JSON string is accepted too
  const parseJson = (value, fallback) => {
    if (typeof value !== 'string') {
      return typeof value === 'undefined' || value === null ? fallback : value;
    }
    try {
      return JSON.parse(value);
    }
    catch(e) {
      return fallback;
    }
  };

  const getHeader = (req, name, fallback) => {
    const headers = req && req.headers ? req.headers : {};
    return parseJson(headers[name], fallback);
  };

  const getModelFieldsHeader = req => {
    const value = getHeader(req, 'am-model-fields', []);
    return Array.isArray(value) ? value.filter(field => typeof field === 'string') : [];
  };

  const getRefFieldsHeader = req => {
    const value = getHeader(req, 'am-ref-fields', {});
    return _.isPlainObject(value) ? value : {};
  };

  const getInlineActionsHeader = req => {
    const value = getHeader(req, 'am-inline-actions', []);
    return Array.isArray(value) ? value.filter(code => typeof code === 'string') : [];
  };

  const getPagination = query => {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const rowsPerPage = Math.min(Math.max(parseInt(query.rows, 10) || 10, 1), MAX_ROWS_PER_PAGE);
    return { page, rowsPerPage };
  };

  // Express-style handler that always answers: an unexpected error becomes a 403 with its message
  const safeHandler = handler => async (req, res) => {
    try {
      await handler(req, res);
    }
    catch(e) {
      if (!res.headersSent) {
        res.status(403).json({ message: e && e.message ? e.message : 'Invalid request' });
      }
    }
  };

  // Reference fields -------------------------------------------------------------------

  const toLowerKeys = obj => {
    return Object.keys(obj).reduce((accumulator, key) => {
      accumulator[key.toLowerCase()] = obj[key];
      return accumulator;
    }, {});
  };

  // Fields used as the label of an item of the model: the app sends them by model slug ("firstname lastname")
  const getModelRefFields = (model, refFields) => {
    if (!model || !_.isPlainObject(refFields)) {
      return null;
    }

    const slug = getModelSlug(model);
    let value = slug ? refFields[slug] : null;
    if (!value) {
      const cleanRefs = toLowerKeys(refFields);
      value = cleanRefs[String(getModelRealname(model)).toLowerCase()] ||
        cleanRefs[String(model.tableName).toLowerCase()];
    }
    if (typeof value !== 'string') {
      return null;
    }

    // Never a masked field: its value would show in the label
    const access = getFieldAccess(model);
    const validFields = _.uniq(value.split(' ').filter(field => isValidAttribute(model, field) && !fields.isUnreadable(access, field)));
    return validFields.length ? validFields : null;
  };

  // "firstname lastname" + { firstname: 'John', lastname: 'Doe' } = "John Doe"
  const fieldsToValues = (fields, values) => {
    const fieldsList = Array.isArray(fields) ? fields : String(fields || '').split(' ').filter(Boolean);
    return fieldsList
      .map(field => {
        const value = _.get(values, field);
        return value === null || typeof value === 'undefined' ? '' : value;
      })
      .join(' ')
      .trim();
  };

  // BelongsTo associations to include, in order to show the referenced items as links
  const getIncludeParams = (model, fieldsToFetch, refFields = {}) => {
    const associations = _.values(model.associations || {})
      .filter(ass => ass.associationType === 'BelongsTo' && fieldsToFetch.includes(ass.foreignKey));

    // One include per foreign key
    return _.uniqBy(associations, ass => ass.foreignKey)
      .map(ass => {
        const target = ass.target;
        const targetPrimaryKeys = getModelPrimaryKeys(target);
        const labelFields = getModelRefFields(target, refFields) || targetPrimaryKeys;

        return {
          path: ass.foreignKey,
          as: ass.as,
          model: typeof target.unscoped === 'function' ? target.unscoped() : target,
          attributes: _.uniq([...labelFields, ...targetPrimaryKeys]),
          labelFields
        };
      });
  };

  const getSequelizeInclude = includeConfig => {
    return includeConfig.map(inc => ({
      model: inc.model,
      as: inc.as,
      attributes: inc.attributes,
      required: false
    }));
  };

  // Replace the foreign keys by { type: 'ref', id, label } and drop the included items
  const refFields = (item, includeConfig) => {
    Object.keys(item).forEach(attr => {
      // Set to empty instead of undefined
      item[attr] = typeof item[attr] === 'undefined' ? '' : item[attr];
    });

    includeConfig.forEach(inc => {
      const related = item[inc.as];
      delete item[inc.as];

      if (!Object.prototype.hasOwnProperty.call(item, inc.path)) {
        return;
      }

      const refId = item[inc.path];
      if (refId === null || refId === '') {
        item[inc.path] = null;
      }
      else if (related) {
        const label = fieldsToValues(inc.labelFields, related);
        item[inc.path] = {
          type: 'ref',
          id: refId,
          label: label === '' ? String(refId) : label
        };
      }
      else {
        item[inc.path] = '(deleted)';
      }
    });

    return item;
  };

  // Like ---------------------------------------------------------------------------------

  const escapeLike = value => {
    return String(value).replace(/[\\%_]/g, '\\$&');
  };

  // SQL Server has no default escape character: the wildcards go in brackets
  const escapeLikeBrackets = value => {
    return String(value).replace(/[[%_]/g, '[$&]');
  };

  const getLikePattern = (mode, escaped) => {
    if (mode === 'starts_with') {
      return `${escaped}%`;
    }
    if (mode === 'ends_with') {
      return `%${escaped}`;
    }
    return `%${escaped}%`;
  };

  // Case insensitive match of a column, whatever its type. mode: contains, starts_with, ends_with.
  // The user value is always escaped by Sequelize (never in a literal) and its wildcards are neutralized
  const getLikeRule = (model, attribute, value, mode = 'contains', negate = false) => {
    const sequelizeInstance = model.sequelize;
    const Sequelize = getSequelizeClass(model);
    const Op = Sequelize.Op;
    const column = getColumn(model, attribute);
    const text = String(value);

    // PostgreSQL: ILIKE on the column cast to text (enum, uuid, numbers), backslash is the default escape character
    if (isPostgres(sequelizeInstance)) {
      return Sequelize.where(
        Sequelize.cast(column, 'text'),
        { [negate ? Op.notILike : Op.iLike]: getLikePattern(mode, escapeLike(text)) }
      );
    }

    // MySQL / MariaDB: backslash is the default escape character
    if (isMySQL(sequelizeInstance)) {
      return Sequelize.where(
        Sequelize.fn('LOWER', column),
        { [negate ? Op.notLike : Op.like]: getLikePattern(mode, escapeLike(text.toLowerCase())) }
      );
    }

    if (isMSSQL(sequelizeInstance)) {
      return Sequelize.where(
        Sequelize.fn('LOWER', column),
        { [negate ? Op.notLike : Op.like]: getLikePattern(mode, escapeLikeBrackets(text.toLowerCase())) }
      );
    }

    // SQLite (and the others): LIKE has no default escape character, so no pattern at all
    const lowerColumn = Sequelize.fn('LOWER', column);
    const lowerValue = Sequelize.fn('LOWER', text);
    const length = Array.from(text).length;

    if (mode === 'starts_with') {
      const start = Sequelize.fn('SUBSTR', lowerColumn, 1, length);
      return Sequelize.where(start, negate ? { [Op.ne]: lowerValue } : lowerValue);
    }
    if (mode === 'ends_with') {
      const end = Sequelize.fn('SUBSTR', lowerColumn, -length);
      return Sequelize.where(end, negate ? { [Op.ne]: lowerValue } : lowerValue);
    }
    return Sequelize.where(Sequelize.fn('INSTR', lowerColumn, lowerValue), negate ? 0 : { [Op.gt]: 0 });
  };

  // A condition that never matches
  const getNoMatchRule = model => {
    const Sequelize = getSequelizeClass(model);
    return Sequelize.where(Sequelize.literal('1'), 0);
  };

  // Filters ------------------------------------------------------------------------------

  const isBlankValue = value => {
    return value === null || typeof value === 'undefined' || value === '';
  };

  const toNumber = (value, field) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === 'string' && /^\s*-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(value)) {
      const number = Number(value);
      // Big integers and long decimals stay strings, the database compares them without losing digits
      return Number.isSafeInteger(number) || String(number) === value.trim() ? number : value.trim();
    }
    throw new QueryError(`Invalid number for the field "${field}"`);
  };

  const toBoolean = (value, field) => {
    if (value === true || value === 1 || value === 'true' || value === '1') {
      return true;
    }
    if (value === false || value === 0 || value === 'false' || value === '0') {
      return false;
    }
    throw new QueryError(`Invalid boolean for the field "${field}"`);
  };

  const toDate = (value, field, type) => {
    if (type === 'DateOnly' && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10);
    }
    // A date without time zone is read as UTC, as the charts group the dates by their UTC day.
    // An ISO 8601 date is read as it is written; anything else is left to the Date of JavaScript
    const text = typeof value === 'number' ? '' : String(value).trim();
    const date = typeof value === 'number' ? dayjs.utc(value) : (ISO_DATE.test(text) ? dayjs.utc(text) : dayjs.utc(new Date(value)));
    const safeDate = date.isValid() ? date : dayjs.utc(new Date(value));
    if (!safeDate.isValid()) {
      throw new QueryError(`Invalid date for the field "${field}"`);
    }
    return type === 'DateOnly' ? safeDate.format('YYYY-MM-DD') : safeDate.toDate();
  };

  // Value of a filter, in the type of its column
  const castValue = (value, type, field) => {
    if (type === 'Number') {
      return toNumber(value, field);
    }
    if (type === 'Boolean') {
      return toBoolean(value, field);
    }
    if (type === 'Date' || type === 'DateOnly') {
      return toDate(value, field, type);
    }
    return value;
  };

  const getDateBound = (date, type) => {
    return type === 'DateOnly' ? date.format('YYYY-MM-DD') : date.toDate();
  };

  // The bounds of a period ("today", "this month"…), as the column wants them
  const getPeriod = (operator, type) => {
    const [start, end] = dayjs.period(operator);
    return [getDateBound(start, type), getDateBound(end, type)];
  };

  // On a date and time column, a day written without a time ("2026-12-05") is the whole day (of the
  // server). -> [start, end] as Date, or null for anything else (a date-only column, a value with a time)
  const getDayBounds = (value, type) => {
    if (type !== 'Date' || !dayjs.isDay(value)) {
      return null;
    }
    const [start, end] = dayjs.dayBounds(value);
    return [start.toDate(), end.toDate()];
  };

  const constructRule = (model, rule, properties) => {
    const Op = getOp(model);
    const field = rule.field;
    const operator = rule.operator;

    // Whitelist the field against the model columns
    if (!isValidFieldPath(model, field)) {
      throw new QueryError(`Invalid filter field "${typeof field === 'string' ? field : ''}"`);
    }
    if (!FILTER_OPERATORS.includes(operator)) {
      throw new QueryError(`Invalid filter operator "${typeof operator === 'string' ? operator : ''}"`);
    }
    // Only scalar values: an object would be read by Sequelize as a condition.
    // `is_one_of` takes a list of them.
    const isScalarValue = value => value === null || typeof value !== 'object';
    if (operator === 'is_one_of' || operator === 'is_between') {
      const valid = Array.isArray(rule.value) && rule.value.length > 0 && rule.value.every(value => value !== null && isScalarValue(value)) &&
        (operator === 'is_one_of' || (rule.value.length === 2 && !rule.value.some(isBlankValue)));
      if (!valid) {
        throw new QueryError(`Invalid values for the field "${field}"`);
      }
    }
    else if (!isScalarValue(rule.value)) {
      throw new QueryError(`Invalid value for the field "${field}"`);
    }

    const property = properties.find(p => p.path === field);
    const type = property ? property.type : '';
    const isText = TEXT_TYPE_KEYS.includes(getTypeKey(getAttributes(model)[field]));
    const isNull = { [Op.is]: null };

    const requireValue = () => {
      if (isBlankValue(rule.value)) {
        throw new QueryError(`Missing value for the field "${field}"`);
      }
      return rule.value;
    };

    // A value an enum does not have: PostgreSQL refuses the whole query, MySQL and SQLite answer "no row" as if
    // the question were right. Said here, with the values the field takes, so that whoever wrote the filter
    // (an AI agent, a link) can fix it.
    if (['is', 'is_not', 'is_one_of'].includes(operator) && property && Array.isArray(property.enum) && property.enum.length) {
      const given = (operator === 'is_one_of' ? rule.value : [rule.value]).filter(value => !isBlankValue(value));
      const unknown = given.find(value => !property.enum.includes(String(value)));
      if (typeof unknown !== 'undefined') {
        throw new QueryError(`"${String(unknown).slice(0, 100)}" is not a value of the field "${field}" (${property.enum.join(', ')})`);
      }
    }

    // A day on a date and time column: the whole day, not its first instant
    const day = ['is', 'is_not', 'is_before', 'is_after'].includes(operator) ? getDayBounds(rule.value, type) : null;
    if (day && operator === 'is') {
      return { [field]: { [Op.gte]: day[0], [Op.lte]: day[1] } };
    }
    if (day && operator === 'is_not') {
      return { [field]: { [Op.or]: [{ [Op.lt]: day[0] }, { [Op.gt]: day[1] }, isNull] } };
    }
    if (day) {
      return { [field]: operator === 'is_before' ? { [Op.lt]: day[0] } : { [Op.gt]: day[1] } };
    }

    // Between two values, both included: numbers, dates and texts
    if (operator === 'is_between') {
      const [from, to] = rule.value;
      const fromDay = getDayBounds(from, type);
      const toDay = getDayBounds(to, type);
      return {
        [field]: {
          [Op.gte]: fromDay ? fromDay[0] : castValue(from, type, field),
          [Op.lte]: toDay ? toDay[1] : castValue(to, type, field)
        }
      };
    }

    // Equality (a null value means "is null")
    if (operator === 'is') {
      if (rule.value === null || typeof rule.value === 'undefined') {
        return { [field]: isNull };
      }
      return { [field]: { [Op.eq]: castValue(rule.value, type, field) } };
    }
    else if (operator === 'is_not') {
      if (rule.value === null || typeof rule.value === 'undefined') {
        return { [field]: { [Op.not]: null } };
      }
      // "<>" is never true for a null in SQL: the items without value are not the given value
      return { [field]: { [Op.or]: [{ [Op.ne]: castValue(rule.value, type, field) }, isNull] } };
    }
    else if (operator === 'is_one_of') {
      return { [field]: { [Op.in]: rule.value.map(value => castValue(value, type, field)) } };
    }
    // Boolean
    else if (operator === 'is_true') {
      return { [field]: { [Op.eq]: true } };
    }
    else if (operator === 'is_false') {
      return { [field]: { [Op.eq]: false } };
    }
    // Exists
    else if (operator === 'is_present') {
      if (isText) {
        return { [field]: { [Op.and]: [{ [Op.not]: null }, { [Op.ne]: '' }] } };
      }
      return { [field]: { [Op.not]: null } };
    }
    else if (operator === 'is_blank') {
      if (isText) {
        return { [field]: { [Op.or]: [isNull, { [Op.eq]: '' }] } };
      }
      return { [field]: isNull };
    }
    // String comparison
    else if (['starts_with', 'ends_with', 'contains'].includes(operator)) {
      return getLikeRule(model, field, requireValue(), operator);
    }
    else if (operator === 'not_contains') {
      return { [Op.or]: [getLikeRule(model, field, requireValue(), 'contains', true), { [field]: isNull }] };
    }
    // Number
    else if (operator === 'is_greater_than') {
      return { [field]: { [Op.gt]: castValue(requireValue(), type, field) } };
    }
    else if (operator === 'is_less_than') {
      return { [field]: { [Op.lt]: castValue(requireValue(), type, field) } };
    }
    // Date
    else if (operator === 'is_before') {
      return { [field]: { [Op.lt]: toDate(requireValue(), field, type) } };
    }
    else if (operator === 'is_after') {
      return { [field]: { [Op.gt]: toDate(requireValue(), field, type) } };
    }

    // The periods: is_today, is_in_last_7_days, is_in_current_month, was_in_previous_year…
    const [start, end] = getPeriod(operator, type);
    return { [field]: { [Op.gte]: start, [Op.lte]: end } };
  };

  const constructGroup = (model, group, properties, state, depth) => {
    const Op = getOp(model);

    if (depth > MAX_FILTERS_DEPTH) {
      throw new QueryError('Too many levels of filters');
    }
    if (!group || !['and', 'or'].includes(group.operator) || !Array.isArray(group.list)) {
      throw new QueryError('Invalid filters');
    }

    const conditions = [];
    group.list.forEach(rule => {
      // An empty line of the query builder
      if (!_.isPlainObject(rule) || _.isEmpty(rule)) {
        return;
      }
      if (rule.type === 'group' || Array.isArray(rule.list)) {
        const condition = constructGroup(model, rule, properties, state, depth + 1);
        if (condition) {
          conditions.push(condition);
        }
        return;
      }
      state.rules++;
      if (state.rules > MAX_FILTERS_RULES) {
        throw new QueryError('Too many filters');
      }
      conditions.push(constructRule(model, rule, properties));
    });

    if (!conditions.length) {
      return null;
    }

    return { [group.operator === 'or' ? Op.or : Op.and]: conditions };
  };

  // { operator: 'and' | 'or', list: [{ field, operator, value } | { type: 'group', operator, list }] }
  // Returns a Sequelize where clause, or null when there is nothing to filter. Throws a QueryError on an invalid filter
  const constructQuery = (model, filters) => {
    const jsonQuery = parseJson(filters, null);
    if (!_.isPlainObject(jsonQuery) || !jsonQuery.operator || !Array.isArray(jsonQuery.list) || !jsonQuery.list.length) {
      return null;
    }

    return constructGroup(model, jsonQuery, getModelProperties(model), { rules: 0 }, 1);
  };

  // Search -------------------------------------------------------------------------------

  // Fields searched by default: the text ones
  const getDefaultSearchFields = model => {
    return getModelProperties(model)
      .filter(key => key.type === 'String' && isValidFieldPath(model, key.path))
      .map(key => key.path);
  };

  const getSearchFields = (model, fieldsToSearchIn) => {
    const requested = Array.isArray(fieldsToSearchIn) ? fieldsToSearchIn : [];
    // Whitelist the fields against the model columns
    const validFields = _.uniq(requested.filter(field => isValidFieldPath(model, field)));
    return validFields.length ? validFields : getDefaultSearchFields(model);
  };

  // Every word of the search has to be found in one of the fields ("john doe" matches firstname + lastname),
  // or the search is the primary key of an item
  // `withId: false` leaves the primary key out (a search through the label of a referenced model)
  const constructSearch = (model, search, fieldsToSearchIn, { withId = true } = {}) => {
    const Op = getOp(model);
    const safeSearch = String(search).trim().slice(0, MAX_SEARCH_LENGTH);
    const fields = getSearchFields(model, fieldsToSearchIn);
    const conditions = [];

    const words = safeSearch.split(/\s+/).filter(Boolean);
    if (fields.length && words.length) {
      const terms = fields.length > 1 && words.length <= MAX_SEARCH_WORDS ? words : [safeSearch];
      const wordsConditions = terms.map(term => ({
        [Op.or]: fields.map(field => getLikeRule(model, field, term))
      }));
      conditions.push(wordsConditions.length > 1 ? { [Op.and]: wordsConditions } : wordsConditions[0]);
    }

    // If the search is a valid id
    const primaryKeys = getModelPrimaryKeys(model);
    if (withId && primaryKeys.length === 1 && !fields.includes(primaryKeys[0])) {
      const property = getModelProperties(model).find(p => p.path === primaryKeys[0]);
      if (property && property.type === 'Number' && /^\d{1,15}$/.test(safeSearch)) {
        conditions.push({ [primaryKeys[0]]: Number(safeSearch) });
      }
    }

    if (!conditions.length) {
      return getNoMatchRule(model);
    }

    return { [Op.or]: conditions };
  };

  // A search also finds the items whose referenced item matches: searching "Müller" in the tickets
  // finds the tickets of the requester "Lucía Müller", as her name is what the list shows.
  // One query per reference shown (`includeConfig`), on the fields that label its items.
  // -> conditions on the foreign keys, to add to the ones of the search with an OR
  const constructReferenceSearch = async (search, includeConfig) => {
    const conditions = [];
    for (const inc of includeConfig) {
      const target = inc.model;
      const primaryKeys = getModelPrimaryKeys(target);
      const labelFields = (inc.labelFields || []).filter(field => isValidFieldPath(target, field) && !primaryKeys.includes(field));
      if (primaryKeys.length !== 1 || !labelFields.length) {
        continue;
      }
      const matches = await target.findAll({
        where: constructSearch(target, search, labelFields, { withId: false }),
        attributes: primaryKeys,
        limit: MAX_REFERENCE_MATCHES,
        raw: true
      });
      if (matches.length) {
        conditions.push({ [inc.path]: { [getOp(target).in]: matches.map(match => match[primaryKeys[0]]) } });
      }
    }
    return conditions;
  };

  // Order --------------------------------------------------------------------------------

  // [['field', 'ASC' | 'DESC'], ...] with fields that are columns of the model
  const validateOrderStructure = (orderConfig, model = null) => {
    if (!orderConfig || !Array.isArray(orderConfig) || orderConfig.length === 0 || orderConfig.length > MAX_ORDER_FIELDS) {
      return false;
    }
    return orderConfig.every(oc => {
      if (!Array.isArray(oc) || oc.length !== 2 || typeof oc[0] !== 'string' || typeof oc[1] !== 'string') {
        return false;
      }
      if (!['ASC', 'DESC'].includes(oc[1].toUpperCase())) {
        return false;
      }
      // Whitelist the field against the model columns when a model is provided
      if (model && !isValidFieldPath(model, oc[0])) {
        return false;
      }
      return true;
    });
  };

  // Validated order, completed by the primary keys so that the pagination is stable
  const getCleanOrderStructure = (orderConfig, model) => {
    const primaryKeys = getModelPrimaryKeys(model);
    // PostgreSQL sorts the empty values as the biggest ones, SQLite and MySQL as the smallest:
    // the same order everywhere, empty values at the end of a descending sort
    const isPostgres = model.sequelize.getDialect() === 'postgres';
    const withNulls = value => {
      const sort = value.toUpperCase();
      if (!isPostgres) {
        return sort;
      }
      return sort === 'DESC' ? 'DESC NULLS LAST' : 'ASC NULLS FIRST';
    };
    const order = validateOrderStructure(orderConfig, model) ?
      orderConfig.map(oc => [oc[0], withNulls(oc[1])]) :
      [];
    const direction = order.length ? 'ASC' : 'DESC';

    primaryKeys.forEach(primaryKey => {
      if (!order.find(oc => oc[0] === primaryKey)) {
        order.push([primaryKey, direction]);
      }
    });

    return order;
  };

  // Misc ---------------------------------------------------------------------------------

  const toFixedIfNecessary = (value, dp) => {
    return +parseFloat(value).toFixed(dp);
  };

  // To be used in this file
  const cleanString = string => {
    return string.toLowerCase().replace(/\W/g, '');
  };

  const buildError = (e, defaultMessage) => {
    // Sequelize validation / unique constraint errors
    if (e && Array.isArray(e.errors) && e.errors.length) {
      const arr = e.errors.map(error => ({
        field: error && error.path ? error.path : '',
        message: error && error.message ? error.message : ''
      }));
      return { message: defaultMessage, error_details: arr };
    }
    else if (e && e.message) {
      return { message: defaultMessage, error_details: [{ message: e.message }] };
    }
    return { message: defaultMessage };
  };

  const getDatabase = () => {
    const firstModel = models().find(mc => !!mc.model && !!mc.model.sequelize);
    if (!firstModel) {
      return null;
    }
    const dialect = getSequelizeDialect(firstModel.model.sequelize);
    return DATABASES[dialect] || dialect || null;
  };

  const getAppConfig = () => {
    return {
      package: pjson.name,
      version: pjson.version,
      database: getDatabase()
    };
  };

  return {
    QueryError,
    MAX_ROWS_PER_PAGE,
    FILTER_OPERATORS,
    getAppConfig,
    buildError,
    safeHandler,
    parseJson,
    getModelFieldsHeader,
    getRefFieldsHeader,
    getInlineActionsHeader,
    getPagination,
    validateOrderStructure,
    getCleanOrderStructure,
    getModelSegment,
    getSegmentQuery,
    getModelActions,
    getModel,
    getModelObject,
    getModelSlug,
    getModelAssociations,
    getModelIdField,
    getModelPrimaryKeys,
    getModelRealname,
    getModelProperties,
    getFieldAccess,
    getUnselectedFields,
    getManagedFields,
    getReadableAttributeNames,
    getAllAttributeNames,
    maskRecord,
    getModelRefFields,
    getAttributeNames,
    getColumnNames,
    isValidAttribute,
    isValidFieldPath,
    getColumn,
    getSequelizeClass,
    getOp,
    fieldsToValues,
    getModelWhereClause,
    getSearchFields,
    constructSearch,
    constructReferenceSearch,
    getIncludeParams,
    getSequelizeInclude,
    refFields,
    constructQuery,
    escapeLike,
    getLikeRule,
    getSequelizeDialect,
    isMySQL,
    isPostgres,
    isSQLite,
    isMSSQL,
    cleanString,
    toFixedIfNecessary
  };
};
