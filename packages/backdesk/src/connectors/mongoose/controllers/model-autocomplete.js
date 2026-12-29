const _ = require('lodash');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getAutocomplete = async (req, res) => {
    const modelName = req.params.model;
    const search = typeof req.query.s === 'string' ? req.query.s.trim().slice(0, 200) : '';
    const refFields = fnHelper.cleanRefFields(req.headers['am-ref-fields']);
    const maxItem = 10;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !search) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const keys = fnHelper.getModelProperties(currentModel);
    // Never a masked field: neither searched nor part of a label
    const searchablePaths = fnHelper.getSchemaPaths(currentModel);
    const defaultFieldsToSearchIn = keys.filter(key => ['String'].includes(key.type) && searchablePaths.includes(key.path)).map(key => key.path);
    const defaultFieldsToFetch = keys.filter(key => !key.path.includes('.') && searchablePaths.includes(key.path)).map(key => key.path);

    const fieldsToSearchIn = refFields[modelName] ? refFields[modelName].split(' ') : defaultFieldsToSearchIn;
    const fieldsToFetch = refFields[modelName] ? refFields[modelName].split(' ') : defaultFieldsToFetch;
    const params = fnHelper.constructSearch(search, fieldsToSearchIn);

    let data;
    try {
      data = await currentModel
        .find(params)
        .select(fieldsToFetch)
        .limit(maxItem)
        .lean();
    }
    catch(e) {
      return res.status(403).json({ message: e.message });
    }

    let formattedData = [];
    if (data.length) {
      // Field to be used for the item label
      const fieldsToDisplay = refFields[modelName] ? refFields[modelName] : '_id';
      formattedData = data.map(d => {
        const label = fieldsToDisplay.replace(/[a-z._]+/gi, word => _.get(d, word));
        return { label, value: d._id };
      });
    }

    res.json({ data: formattedData });
  };

  return getAutocomplete;
};
