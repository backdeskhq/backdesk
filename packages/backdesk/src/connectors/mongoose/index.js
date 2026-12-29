// Mongoose data connector (ex adminmate-express-mongoose).
// `(_conf) => api`, same keys as the Sequelize connector.
module.exports = _conf => {
  const fnHelper = require('./helpers/functions')(_conf);

  return {
    // App config
    getAppConfig: fnHelper.getAppConfig,
    getDatabase: () => 'mongodb',

    // General
    getModelProperties: fnHelper.getModelProperties,
    // Fields the schema keeps out of the queries (`select: false`): hidden unless the configuration shows them
    getUnselectedFields: fnHelper.getUnselectedFields,
    // Dates the ORM writes itself (createdAt, updatedAt): read-only unless the configuration opens them
    getManagedFields: fnHelper.getManagedFields,
    getModelRealname: fnHelper.getModelRealname,
    getModelRelationships: fnHelper.getModelAssociations,
    getModelPrimaryKeys: fnHelper.getModelPrimaryKeys,
    getModelWhereClause: fnHelper.getModelWhereClause,

    // CRUD
    modelGetAll: require('./controllers/model-getall')(_conf),
    modelGetIn: require('./controllers/model-getin')(_conf),
    modelGetOne: require('./controllers/model-getone')(_conf),
    modelGetRefs: require('./controllers/model-getrefs')(_conf),
    modelPostOne: require('./controllers/model-postone')(_conf),
    modelPutOne: require('./controllers/model-putone')(_conf),
    modelDeleteSome: require('./controllers/model-deletesome')(_conf),
    modelGetAutocomplete: require('./controllers/model-autocomplete')(_conf),

    // One aggregate query, for the AI agents
    modelAggregate: require('./controllers/model-aggregate')(_conf),

    // A free read-only aggregation pipeline, for the agent keys that allow it
    rawQuery: require('./controllers/raw-query')(_conf),
    // Where a model is stored: what an agent needs to write its own queries
    getModelStorage: model => ({ collection: model.collection.name })
  };
};
