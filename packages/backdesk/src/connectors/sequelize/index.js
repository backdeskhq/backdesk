// Sequelize data connector (PostgreSQL, MySQL / MariaDB, SQLite).
// _conf = { models: [{ slug, model, actions, segments, options }] }
// The ORM is never required: it is reached through the models (model.sequelize, model.sequelize.constructor).
module.exports = _conf => {
  _conf.models = _conf.models || [];

  // Helpers
  const fnHelper = require('./helpers/functions')(_conf);

  // CRUD
  const getAll = require('./controllers/model-getall')(_conf);
  const getIn = require('./controllers/model-getin')(_conf);
  const getOne = require('./controllers/model-getone')(_conf);
  const getRefs = require('./controllers/model-getrefs')(_conf);
  const postOne = require('./controllers/model-postone')(_conf);
  const putOne = require('./controllers/model-putone')(_conf);
  const deleteSome = require('./controllers/model-deletesome')(_conf);
  const getAutocomplete = require('./controllers/model-autocomplete')(_conf);

  const api = {
    // App config
    getAppConfig: fnHelper.getAppConfig,

    // General
    getModelProperties: fnHelper.getModelProperties,
    // Attributes the default scope of a model leaves out: hidden unless the configuration shows them
    getUnselectedFields: fnHelper.getUnselectedFields,
    // Dates the ORM writes itself (createdAt, updatedAt, deletedAt): read-only unless the configuration opens them
    getManagedFields: fnHelper.getManagedFields,
    getModelRealname: fnHelper.getModelRealname,
    getModelRelationships: fnHelper.getModelAssociations,
    getModelPrimaryKeys: fnHelper.getModelPrimaryKeys,
    getModelWhereClause: fnHelper.getModelWhereClause,

    // CRUD
    modelGetAll: getAll,
    modelGetIn: getIn,
    modelGetOne: getOne,
    modelGetRefs: getRefs,
    modelPostOne: postOne,
    modelPutOne: putOne,
    modelDeleteSome: deleteSome,
    modelGetAutocomplete: getAutocomplete,

    // One aggregate query, for the AI agents
    modelAggregate: require('./controllers/model-aggregate')(_conf),

    // A free read-only SQL query, for the agent keys that allow it
    rawQuery: require('./controllers/raw-query')(_conf),
    // Where a model is stored: what an agent needs to write its own queries
    getModelStorage: model => {
      const table = model.getTableName();
      const storage = { table: typeof table === 'string' ? table : `${table.schema}.${table.tableName}`, dialect: model.sequelize.getDialect() };
      // Only the fields whose column has another name
      const columns = {};
      const attributes = typeof model.getAttributes === 'function' ? model.getAttributes() : model.rawAttributes || {};
      // The hidden fields are not described
      const visible = fnHelper.getAttributeNames(model);
      Object.keys(attributes).filter(name => visible.includes(name)).forEach(name => {
        if (attributes[name] && attributes[name].field && attributes[name].field !== name) {
          columns[name] = attributes[name].field;
        }
      });
      if (Object.keys(columns).length) {
        storage.columns = columns;
      }
      return storage;
    }
  };

  return api;
};
