const _ = require('lodash');
const compositeHelper = require('../helpers/composite');

const MAX_IDS = 500;

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  // Labels of a list of items, to show the references as "John Doe" instead of an id
  const getRefs = async (req, res) => {
    const query = req.query || {};
    const modelName = req.params.model;
    const refFields = fnHelper.getRefFieldsHeader(req);

    if (!query.ids) {
      return res.status(403).json({ message: 'Missing parameter ids' });
    }

    const ids = (Array.isArray(query.ids) ? query.ids : [query.ids])
      .filter(id => ['string', 'number'].includes(typeof id))
      .slice(0, MAX_IDS);

    const defaultResponse = () => res.json({
      data: ids.map(id => ({ value: id, label: id }))
    });

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      // If no ref fields, return default response
      if (!refFields[modelName]) {
        return defaultResponse();
      }
      return res.status(403).json({ message: 'Invalid request' });
    }

    // If no (valid) ref fields, return default response
    const labelFields = fnHelper.getModelRefFields(currentModel, refFields);
    if (!labelFields || !ids.length) {
      return defaultResponse();
    }

    // Get model primary keys
    const primaryKeys = fnHelper.getModelPrimaryKeys(currentModel);
    const idField = fnHelper.getModelIdField(currentModel);
    const whereClause = fnHelper.getModelWhereClause(currentModel, ids);

    const data = await currentModel.findAll({
      where: whereClause,
      attributes: _.uniq([...labelFields, ...primaryKeys])
    });

    // Clean data
    const cleanData = data.map(item => item.toJSON());

    // Annotate items
    compositeHelper.annotateItems(primaryKeys, cleanData);

    // Format the response
    const formattedData = ids.map(_id => {
      const match = cleanData.find(d => String(d[idField]) === String(_id));
      const label = match ? fnHelper.fieldsToValues(labelFields, match) : _id;
      return { value: _id, label: label === '' ? _id : label };
    });

    res.json({
      data: formattedData
    });
  };

  return fnHelper.safeHandler(getRefs);
};
