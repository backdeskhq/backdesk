module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getIn = async (modelName, ids) => {
    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return null;
    }

    // Get corresponding items
    const items = await currentModel
      .find({ _id: { $in: (Array.isArray(ids) ? ids : []).map(String) } })
      .lean();

    return items;
  };

  return getIn;
};
