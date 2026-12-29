// Ported from adminmate-express-mongoose. The host's Mongoose is reached through the
// models (`model.base`), never through a require of our own: two copies of Mongoose
// in one process do not share connections nor types.
const { serializeError } = require('serialize-error');
const _ = require('lodash');
const dayjs = require('../../../dates');
const pjson = require('../../../../package.json');
const fields = require('../../../fields');

module.exports = _conf => {
  // ObjectId constructor of the host's Mongoose (works from Mongoose 5.9 to 8)
  const getObjectId = () => {
    const modelConfig = (_conf.models || []).find(m => m && m.model && m.model.base && m.model.base.Types);
    return modelConfig ? modelConfig.model.base.Types.ObjectId : null;
  };

  // Strict 24-hex check: isValidObjectId accepts any 24-char string, which throws
  // when constructing an ObjectId from a non-hex value.
  const isStrictObjectId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

  // In order that aggregate queries work well (no casting there)
  const toObjectIdIfPossible = value => {
    const ObjectId = getObjectId();
    return ObjectId && isStrictObjectId(value) ? new ObjectId(value) : value;
  };

  // A filter field comes from the browser: never let it be an operator ($where, $expr...)
  const isSafeFilterField = field => {
    return typeof field === 'string' && !!field && !field.startsWith('$') && !field.includes('\0') && field.length <= 200;
  };

  // The access levels of the fields of a model, decided at boot (src/fields.js, src/app/declared.js)
  const getFieldAccess = model => {
    return fields.accessOf((_conf.models || []).find(m => m && m.model === model));
  };

  const isHiddenPath = (model, path) => {
    return fields.isHidden(getFieldAccess(model), path);
  };

  // The paths the schema itself keeps out of the queries (`select: false`)
  const getUnselectedFields = model => {
    const paths = model && model.schema && model.schema.paths ? model.schema.paths : {};
    return Object.keys(paths).filter(key => paths[key] && paths[key].options && paths[key].options.select === false);
  };

  // The dates Mongoose writes itself (`timestamps` option of the schema): createdAt and updatedAt, under
  // the names the schema gives them. Nobody types them: read-only unless the configuration says otherwise.
  const getManagedFields = model => {
    const schema = model && model.schema;
    const timestamps = schema && schema.options ? schema.options.timestamps : null;
    if (!timestamps) {
      return [];
    }
    const custom = typeof timestamps === 'object' ? timestamps : {};
    const managed = [];
    ['createdAt', 'updatedAt'].forEach(key => {
      if (custom[key] !== false) {
        managed.push(typeof custom[key] === 'string' ? custom[key] : key);
      }
    });
    return managed.filter(name => !!schema.paths[name]);
  };

  // The hidden fields are not described: for the rest of the code they do not exist
  const getModelProperties = model => {
    let modelFields = [];
    const modelProps = model.schema.paths;
    const access = getFieldAccess(model);

    Object.keys(modelProps).forEach(key => {
      if (key === '__v' || isHiddenPath(model, key)) {
        return;
      }
      let property = {
        path: key,
        type: modelProps[key].instance
      };

      // 'read', 'reveal' or 'masked': left out when the field is shown and edited
      const level = fields.levelOf(access, key);
      if (level !== 'write') {
        property.access = level;
      }

      if (property.type === 'Array') {
        const optionsTypes = modelProps[key].options.type;
        if (optionsTypes && optionsTypes[0] && typeof optionsTypes[0] === 'function') {
          property.type = `ArrayOf${optionsTypes[0].name}`;
        }
        else if (optionsTypes && optionsTypes[0] && optionsTypes[0].type && typeof optionsTypes[0].type === 'function') {
          property.type = `ArrayOf${optionsTypes[0].type.name}`;
        }
        else {
          property.type = 'ArrayOfObject';
        }
      }

      // Required option
      if (modelProps[key].options.required) {
        property.required = true;
      }

      // Default value option
      if (typeof modelProps[key].options.default !== 'undefined') {
        if (typeof modelProps[key].options.default === 'function') {
          property.default = modelProps[key].options.default();
        }
        else {
          property.default = modelProps[key].options.default;
        }
      }

      // Enum option
      if (modelProps[key].options.enum) {
        if (modelProps[key].enumValues) {
          property.enum = modelProps[key].enumValues;
        }
        else if (modelProps[key].options.enum.values) {
          property.enum = modelProps[key].options.enum.values
        }
      }

      // Ref option
      if (modelProps[key].options.ref) {
        property.ref = modelProps[key].options.ref;
      }

      // RefPath option
      if (modelProps[key].options.refPath) {
        property.refPath = modelProps[key].options.refPath;
      }

      if (key === '_id') {
        modelFields.unshift(property);
      }
      else {
        modelFields.push(property);
      }
    });

    return modelFields;
  };

  // Return real mongoose model name
  const getModelRealname = model => {
    return model.modelName;
  };

  // Escape a user provided string before using it inside a RegExp
  const escapeRegExp = value => {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  // The paths of the schema a query may use (search, sort, aggregate), nested paths included:
  // neither the hidden nor the masked ones
  const getSchemaPaths = model => {
    if (!model || !model.schema || !model.schema.paths) {
      return [];
    }
    const access = getFieldAccess(model);
    return Object.keys(model.schema.paths).filter(path => path !== '__v' && !fields.isUnreadable(access, path));
  };

  // A filter on a hidden or masked field would give its value away, one character at a time
  const assertFiltersAllowed = (model, filters) => {
    const field = fields.findUnreadableFilterField(getFieldAccess(model), filters);
    if (field !== null) {
      throw new Error(`Invalid filter field "${field}"`);
    }
  };

  // Projection of a query that reads whole documents: everything but the hidden and masked fields
  const getReadableProjection = model => {
    return getFieldAccess(model).unreadable.map(path => `-${path}`);
  };

  // Replaces the masked values of a fetched document by { type: 'masked' }
  const maskRecord = (model, item) => {
    return fields.maskRecord(getFieldAccess(model), item);
  };

  // Check that a user provided field name exists in the schema
  const isValidFieldPath = (model, path) => {
    if (typeof path !== 'string' || !path || path.startsWith('$') || path.includes('\0')) {
      return false;
    }
    return getSchemaPaths(model).includes(path);
  };

  // Referenced documents a search goes through, per reference shown in the list
  const MAX_REFERENCE_MATCHES = 500;

  // Maximum number of words used to compute search permutations (n! combinations)
  const MAX_PERMUTATION_WORDS = 4;

  // To be used in this file
  const permutations = list => {
    if (list.length <= 1) {
      return list.slice();
    }

    let result = [],
      i = 0,
      j,
      current,
      rest;

    for(; i < list.length; i++) {
      rest = list.slice(); // make a copy of list
      current = rest.splice(i, 1);
      const permutationsRest = permutations(rest);
      for(j = 0; j < permutationsRest.length; j++) {
        result.push(current.concat(permutationsRest[j]));
      }
    }
    return result;
  };

  // To be used in this file
  const cleanString = string => {
    return string.toLowerCase().replace(/\W/g, '');
  };

  // Is the field a date of the schema? (dates are compared as Date objects, and a day is a whole day)
  const isDateField = (model, field) => {
    const path = model && model.schema && model.schema.paths ? model.schema.paths[field] : null;
    return !!path && path.instance === 'Date';
  };

  // `model`: the model the filters are about, for what depends on the type of a field
  const queryRule = (rule, model = null) => {
    if (rule.type === 'group') {
      return queryRuleSet(rule, model);
    }
    let q = {};
    if (!rule || !isSafeFilterField(rule.field)) {
      return q;
    }
    const isDate = isDateField(model, rule.field);
    // A day written without a time ("2026-12-05") on a date field is the whole day (of the server)
    const day = isDate && dayjs.isDay(rule.value) ? dayjs.dayBounds(rule.value).map(bound => bound.toDate()) : null;
    if (day && rule.operator === 'is') {
      q[rule.field] = { $gte: day[0], $lte: day[1] };
    }
    else if (day && rule.operator === 'is_not') {
      q[rule.field] = { $not: { $gte: day[0], $lte: day[1] } };
    }
    else if (day && rule.operator === 'is_before') {
      q[rule.field] = { $lt: day[0] };
    }
    else if (day && rule.operator === 'is_after') {
      q[rule.field] = { $gt: day[1] };
    }
    // Between two values, both included
    else if (rule.operator === 'is_between') {
      const bounds = Array.isArray(rule.value) && rule.value.length === 2 ? rule.value : [null, null];
      const bound = (value, index) => {
        if (!isDate) {
          return value;
        }
        return dayjs.isDay(value) ? dayjs.dayBounds(value)[index].toDate() : dayjs(value).toDate();
      };
      q[rule.field] = { $gte: bound(bounds[0], 0), $lte: bound(bounds[1], 1) };
    }
    else if (rule.operator === 'is') {
      q[rule.field] = { $eq: toObjectIdIfPossible(rule.value) };
    }
    else if (rule.operator === 'is_not') {
      q[rule.field] = { $ne: toObjectIdIfPossible(rule.value) };
    }
    else if (rule.operator === 'is_one_of') {
      q[rule.field] = { $in: (Array.isArray(rule.value) ? rule.value : []).map(toObjectIdIfPossible) };
    }
    // Date
    else if (rule.operator === 'is_before') {
      // In order that aggregate queries to work well
      q[rule.field] = { $lt: dayjs(rule.value).toDate() };
    }
    else if (rule.operator === 'is_after') {
      // In order that aggregate queries to work well
      q[rule.field] = { $gt: dayjs(rule.value).toDate() };
    }
    // The periods: is_today, is_in_last_7_days, is_in_current_month, was_in_previous_year…
    else if (dayjs.isPeriod(rule.operator)) {
      const [start, end] = dayjs.period(rule.operator);
      q[rule.field] = { $gte: start.toDate(), $lte: end.toDate() };
    }
    // Number
    else if (rule.operator === 'is_greater_than') {
      q[rule.field] = { $gt: rule.value };
    }
    else if (rule.operator === 'is_less_than') {
      q[rule.field] = { $lt: rule.value };
    }
    // Boolean
    else if (rule.operator === 'is_true') {
      q[rule.field] = { $eq: true };
    }
    else if (rule.operator === 'is_false') {
      q[rule.field] = { $eq: false };
    }
    // Exists
    else if (rule.operator === 'is_present') {
      q[rule.field] = { $exists: true };
    }
    else if (rule.operator === 'is_blank') {
      q[rule.field] = { $exists: false };
    }
    // String comparison
    else if (rule.operator === 'starts_with') {
      const regexp = new RegExp(`^${escapeRegExp(rule.value)}`);
      q[rule.field] = { $regex: regexp, $options: 'i' };
    }
    else if (rule.operator === 'ends_with') {
      const regexp = new RegExp(`${escapeRegExp(rule.value)}$`);
      q[rule.field] = { $regex: regexp, $options: 'i' };
    }
    else if (rule.operator === 'contains') {
      const regexp = new RegExp(escapeRegExp(rule.value));
      q[rule.field] = { $regex: regexp, $options: 'i' };
    }
    else if (rule.operator === 'not_contains') {
      const regexp = new RegExp(`^((?!${escapeRegExp(rule.value)}).)*$`);
      q[rule.field] = { $regex: regexp, $options: 'i' };
    }
    return q;
  };

  const queryRuleSet = (ruleSet, model = null) => {
    const conditions = {
      'and': '$and',
      'or': '$or'
    };

    return {
      [conditions[ruleSet.operator]]: ruleSet.list.map(
        rule => rule.list ? queryRuleSet(rule, model) : queryRule(rule, model)
      )
    }
  };

  const toFixedIfNecessary = (value, dp) => {
    return +parseFloat(value).toFixed(dp);
  };

  const constructQuery = (jsonQuery, model = null) => {
    if (jsonQuery.operator && jsonQuery.list && jsonQuery.list.length) {
      return queryRuleSet(jsonQuery, model);
    }
    return null;
  };

  const fieldsToValues = (string, values) => {
    return string.replace(/[a-z._]+/gi, word => {
      return _.get(values, word);
    });
  };

  const refFields = (item, fieldsToPopulate) => {
    const attributes = Object.keys(item);
    attributes.forEach(attr => {

      // Set to empty instead of undefined
      item[attr] = typeof item[attr] === 'undefined' ? '' : item[attr];

      // Manage populate fields
      const matchingField = fieldsToPopulate.find(field => field.path === attr);

      if (matchingField) {
        let fieldsList = '';
        if (matchingField.multipleRefField && matchingField.multipleValues) {
          const modelToCheck = item[matchingField.multipleRefField];
          if (modelToCheck && matchingField.multipleValues[modelToCheck]) {
            fieldsList = matchingField.multipleValues[modelToCheck];
          }
          else {
            fieldsList = '_id';
          }
        }
        else {
          fieldsList = matchingField.select;
        }

        const label = String(fieldsList).replace(/[a-z._]+/gi, word => {
          return _.get(item, `${attr}.${word}`);
        });

        if (item[attr]) {
          item[attr] = {
            type: 'ref',
            id: item[attr]._id,
            label
          };
        }
        else {
          item[attr] = '(deleted)';
        }
      }
    });
    return item;
  };

  const getFieldsToPopulate = (keys, fieldsToFetch, refFields = {}) => {
    // Create query populate config
    let fieldsToPopulate = [];
    fieldsToFetch.forEach(field => {
      const matchingField = keys.find(k => k.path === field);
      const isItObjectIdField = matchingField && matchingField.type?.toLowerCase() === 'objectid';
      if (isItObjectIdField && (matchingField.ref || matchingField.refPath)) {

        let fieldToSelect = '_id';
        let toPush = {
          path: field,
          select: '_id'
        };

        // For ref attributes
        if (matchingField.ref) {
          const matchingModel = _conf.models.find(m => m.model.modelName === matchingField.ref);
          if (matchingModel && matchingModel.slug && refFields[matchingModel.slug]) {
            toPush.select = refFields[matchingModel.slug];
          }
        }
        // For refPath attributes
        else if (matchingField.refPath) {
          const multipleValues = {};
          const refPathField = keys.find(k => k.path === matchingField.refPath);
          if (refPathField && refPathField.enum) {
            refPathField.enum.forEach(modelName => {
              multipleValues[modelName] = '_id';
              const matchingModel = _conf.models.find(m => m.model.modelName === modelName);
              if (matchingModel && matchingModel.slug && refFields[matchingModel.slug]) {
                // Merge all ref models fields
                fieldToSelect += ` ${refFields[matchingModel.slug]}`;
                multipleValues[modelName] = refFields[matchingModel.slug];
              }
            });
            toPush.select = fieldToSelect || '_id';
            toPush.multipleRefField = matchingField.refPath;
            toPush.multipleValues = multipleValues;
          }
        }

        fieldsToPopulate.push(toPush);
      }
    });

    return fieldsToPopulate;
  };

  const constructSearch = (search, fieldsToSearchIn, fieldsToPopulate = []) => {
    const params = { $or: [] };
    const safeSearch = escapeRegExp(search);

    fieldsToSearchIn.forEach(field => {
      params.$or.push({ [field]: { '$regex': safeSearch, '$options': 'i' } });
    });

    // If the search looks like a real mongodb ObjectId (24 hex chars).
    // isValidObjectId is too permissive (accepts any 24-char string),
    // which causes Cast errors for values like "foo.myshopify.com" (24 chars but not hex).
    if (/^[a-f\d]{24}$/i.test(search)) {
      params.$or.push({ _id: search });
      fieldsToPopulate.forEach(field => {
        params.$or.push({ [field.path]: search });
      });
    }

    // If the search terms contains multiple words and there is multiple fields to search in
    if (/\s/.test(search) && fieldsToSearchIn.length > 1) {
      // Create all search combinaisons for $regexMatch
      const searchPieces = search.split(/\s+/).filter(Boolean);
      // Permutations are factorial: above MAX_PERMUTATION_WORDS words we only keep the given order
      const combinations = searchPieces.length <= MAX_PERMUTATION_WORDS ? permutations(searchPieces) : [searchPieces];
      const searchCombinaisons = combinations
        .map(comb => escapeRegExp(cleanString(comb.join(''))))
        .filter(Boolean)
        .join('|');
      const concatFields = fieldsToSearchIn.map(field => `$${field}`);

      params.$or.push({
        $expr: {
          $regexMatch: {
            input: {
              $concat: concatFields
            },
            regex: new RegExp(searchCombinaisons),
            options: 'i'
          }
        }
      });
    }

    return params;
  };

  // A search also finds the documents whose referenced document matches: searching "Müller" in the
  // tickets finds the tickets of the requester "Lucía Müller", as her name is what the list shows.
  // One query per reference shown (`fieldsToPopulate`), on the fields that label its documents.
  // -> conditions on the reference fields, to add to the `$or` of the search
  const constructReferenceSearch = async (search, keys, fieldsToPopulate) => {
    const conditions = [];
    const safeSearch = escapeRegExp(search);
    for (const populated of fieldsToPopulate) {
      const key = keys.find(k => k.path === populated.path);
      const target = key && key.ref ? _conf.models.find(m => m.model && m.model.modelName === key.ref) : null;
      // A `refPath` reference points to several models: left out
      if (!target || populated.multipleRefField || typeof populated.select !== 'string') {
        continue;
      }
      const searchable = getSchemaPaths(target.model);
      const labelFields = populated.select.split(' ').filter(field => field !== '_id' && searchable.includes(field));
      if (!labelFields.length) {
        continue;
      }
      const matches = await target.model
        .find({ $or: labelFields.map(field => ({ [field]: { $regex: safeSearch, $options: 'i' } })) })
        .select('_id')
        .limit(MAX_REFERENCE_MATCHES)
        .lean();
      if (matches.length) {
        conditions.push({ [populated.path]: { $in: matches.map(match => match._id) } });
      }
    }
    return conditions;
  };

  const getModelWhereClause = (model, idsArray) => {
    return { _id: idsArray };
  };

  const getModelPrimaryKeys = model => {
    return ['_id'];
  };

  const getModelAssociations = model => {
    // Get current model mongoose realname
    const currentModelRealName = getModelRealname(model);

    if (!currentModelRealName) {
      return [];
    }

    // List all the models that reference the current model
    const associationsList = [];
    _conf.models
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
          })
        }
      });

    return associationsList;
  };

  const getModel = modelCode => {
    if (!modelCode) {
      return null;
    }

    const currentModel = _conf.models.find(m => m.slug === modelCode);

    return currentModel;
  };

  const getModelObject = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.model;
  };

  const getModelSegments = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.segments;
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

    return currentModel.segments
      .find(s => s.code === segmentCode);
  };

  const buildError = (e, defaultMessage) => {
    if (e && e.errors) {
      let arr = [];
      Object.entries(e.errors).forEach(value => {
        arr.push({ field: value[0], message: value[1].message });
      });
      return { message: defaultMessage, error_details: arr };
    }
    else if (e && e.message) {
      const errorObject = serializeError(e);
      const arr = [{
        message: errorObject.message
      }];
      return { message: defaultMessage, error_details: arr };
    }
    return { message: defaultMessage };
  };

  const validateOrderStructure = (orderConfig, model = null) => {
    if (!orderConfig || !Array.isArray(orderConfig) || orderConfig.length === 0) {
      return false;
    }
    return orderConfig.every(oc => {
      if (!Array.isArray(oc) || oc.length !== 2 || typeof oc[0] !== 'string' || typeof oc[1] !== 'string') {
        return false;
      }
      if (!['ASC', 'DESC'].includes(oc[1].toUpperCase())) {
        return false;
      }
      // Whitelist the field against the schema when a model is provided
      if (model && !isValidFieldPath(model, oc[0])) {
        return false;
      }
      return true;
    });
  };

  const getCleanOrderStructure = orderConfig => {
    const order = {};
    orderConfig.forEach(oc => {
      order[oc[0]] = String(oc[1]).toLowerCase();
    });
    return order;
  };

  const getAppConfig = () => {
    return {
      package: pjson.name,
      version: pjson.version
    };
  };

  // The AM-Ref-Fields header: { model_slug: 'firstname lastname' }
  const cleanRefFields = value => {
    const clean = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return clean;
    }
    Object.keys(value).forEach(key => {
      if (typeof value[key] === 'string' && value[key].length <= 500) {
        clean[key] = value[key];
      }
    });
    return clean;
  };

  // Keep only the paths that exist in the schema (user provided lists of fields)
  const keepValidFieldPaths = (model, paths) => {
    if (!Array.isArray(paths)) {
      return [];
    }
    const schemaPaths = getSchemaPaths(model);
    return paths.filter(path => typeof path === 'string' && schemaPaths.includes(path));
  };

  return {
    getAppConfig,
    getCleanOrderStructure,
    validateOrderStructure,
    getModelSegment,
    getModelSegments,
    getModelActions,
    getModelObject,
    getModelAssociations,
    getModelPrimaryKeys,
    getModelWhereClause,
    getModelRealname,
    getModelProperties,
    getFieldAccess,
    getUnselectedFields,
    getManagedFields,
    assertFiltersAllowed,
    getReadableProjection,
    maskRecord,
    constructSearch,
    constructReferenceSearch,
    getFieldsToPopulate,
    refFields,
    escapeRegExp,
    getSchemaPaths,
    isValidFieldPath,
    keepValidFieldPaths,
    cleanRefFields,
    fieldsToValues,
    constructQuery,
    toFixedIfNecessary,
    cleanString,
    buildError,
    permutations
  };
};
