module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getOne = async (req, res) => {
    const modelName = req.params.model;
    const modelItemId = req.params.id;
    const fieldsToFetch = req.headers['am-model-fields'] || [];
    const refFields = fnHelper.cleanRefFields(req.headers['am-ref-fields']);

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const keys = fnHelper.getModelProperties(currentModel);
    const defaultFieldsToFetch = keys.map(key => key.path);
    const validFieldsToFetch = fnHelper.keepValidFieldPaths(currentModel, fieldsToFetch);
    const fieldsToFetchSafe = validFieldsToFetch.length ? validFieldsToFetch : defaultFieldsToFetch;

    // Build ref fields for the model (for mongoose population purpose)
    const fieldsToPopulate = fnHelper.getFieldsToPopulate(keys, fieldsToFetchSafe, refFields);

    let data;
    try {
      data = await currentModel
        .findById(String(modelItemId))
        .select(fieldsToFetchSafe)
        .populate(fieldsToPopulate)
        .lean();
    }
    catch(e) {
      return res.status(403).json({ message: e.message });
    }

    if (!data) {
      return res.status(403).json({ message: 'Item not found' });
    }

    data = fnHelper.refFields(data, fieldsToPopulate);

    res.json({
      data
    });
  };

  return getOne;
};
