module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  // Not an Express handler: called by the CSV export and the actions with a model slug and a list of ids.
  // The hidden and masked fields are left out, unless `whole` (for the code of the host app, such as the
  // filter of an action)
  const getIn = async (modelName, ids, { whole = false } = {}) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return null;
    }

    // Get corresponding items
    const items = await currentModel
      .find({ _id: { $in: (Array.isArray(ids) ? ids : []).map(String) } })
      // Whole: with the fields the schema keeps out of its queries (`select: false`)
      .select(whole ? fnHelper.getUnselectedFields(currentModel).map(path => `+${path}`) : fnHelper.getReadableProjection(currentModel))
      .lean();

    return items;
  };

  return getIn;
};
