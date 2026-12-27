const _ = require('lodash');
const compositeHelper = require('../helpers/composite');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getAutocomplete = async (req, res) => {
    const query = req.query || {};
    const modelName = req.params.model;
    const search = typeof query.s === 'string' ? query.s.trim() : '';
    const refFields = fnHelper.getRefFieldsHeader(req);
    const maxItem = 10;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !search) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Get model primary keys
    const primaryKeys = fnHelper.getModelPrimaryKeys(currentModel);
    const idField = fnHelper.getModelIdField(currentModel);

    // Fields used as the label of the items: searched in and displayed
    const labelFields = fnHelper.getModelRefFields(currentModel, refFields);
    const fieldsToSearchIn = labelFields ? labelFields.filter(field => fnHelper.isValidFieldPath(currentModel, field)) : [];
    const fieldsToFetch = labelFields || primaryKeys;

    // Search clause
    const findParams = fnHelper.constructSearch(currentModel, search, fieldsToSearchIn);

    // Fetch data
    const data = await currentModel.findAll({
      where: findParams,
      attributes: _.uniq([...fieldsToFetch, ...primaryKeys]),
      order: primaryKeys.map(primaryKey => [primaryKey, 'ASC']),
      limit: maxItem
    });

    // Format data for the admin dashboard
    const cleanData = data.map(item => item.toJSON());

    // Annotate items
    compositeHelper.annotateItems(primaryKeys, cleanData);

    const formattedData = cleanData.map(d => {
      const label = fnHelper.fieldsToValues(fieldsToFetch, d);
      return { label: label === '' ? String(d[idField]) : label, value: d[idField] };
    });

    res.json({ data: formattedData });
  };

  return fnHelper.safeHandler(getAutocomplete);
};
