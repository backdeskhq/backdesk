module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  // Not an Express handler: called by the actions and the CSV export with a model slug and a list of ids
  const getIn = async (modelName, ids) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return null;
    }

    if (!Array.isArray(ids) || !ids.length) {
      return [];
    }

    // Get corresponding items
    const whereClause = fnHelper.getModelWhereClause(currentModel, ids);
    const items = await currentModel.findAll({
      where: whereClause
    });

    return items.map(item => item.toJSON());
  };

  return getIn;
};
