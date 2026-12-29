module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  // Not an Express handler: called by the actions and the CSV export with a model slug and a list of ids.
  // The hidden and masked fields are left out, unless `whole` (for the code of the host app, such as the
  // filter of an action)
  const getIn = async (modelName, ids, { whole = false } = {}) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return null;
    }

    if (!Array.isArray(ids) || !ids.length) {
      return [];
    }

    // Get corresponding items
    const whereClause = fnHelper.getModelWhereClause(currentModel, ids);
    const findParams = { where: whereClause };
    if (whole) {
      // With the attributes the default scope of the model leaves out
      findParams.attributes = fnHelper.getAllAttributeNames(currentModel);
    }
    else if (fnHelper.getFieldAccess(currentModel).unreadable.length) {
      findParams.attributes = fnHelper.getReadableAttributeNames(currentModel);
    }
    const items = await currentModel.findAll(findParams);

    return items.map(item => item.toJSON());
  };

  return getIn;
};
