const _ = require('lodash');
const compositeHelper = require('../helpers/composite');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getOne = async (req, res) => {
    const modelName = req.params.model;
    const modelItemId = req.params.id;
    const fieldsToFetch = fnHelper.getModelFieldsHeader(req);
    const refFields = fnHelper.getRefFieldsHeader(req);

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !['string', 'number'].includes(typeof modelItemId) || modelItemId === '') {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Get model primary keys
    const primaryKeys = fnHelper.getModelPrimaryKeys(currentModel);
    const whereClause = fnHelper.getModelWhereClause(currentModel, [modelItemId]);

    // Fields to fetch: the given ones when they are attributes of the model, else all of them
    const defaultFieldsToFetch = fnHelper.getAttributeNames(currentModel);
    const validFields = _.intersection(fieldsToFetch, defaultFieldsToFetch);
    const fieldsToFetchSafe = validFields.length ? validFields : defaultFieldsToFetch;

    // Build ref fields for the model (for sequelize include purpose)
    const includeConfig = fnHelper.getIncludeParams(currentModel, fieldsToFetchSafe, refFields);

    // Attributes to fetch (just to be sure primary keys are in)
    const attributes = _.uniq([...fieldsToFetchSafe, ...primaryKeys]);

    const item = await currentModel.findOne({
      where: whereClause,
      attributes,
      include: fnHelper.getSequelizeInclude(includeConfig)
    });

    if (!item) {
      return res.status(403).json({ message: 'Item not found' });
    }

    // Format data for the admin dashboard
    const data = fnHelper.refFields(item.toJSON(), includeConfig);

    // Annotate items
    compositeHelper.annotateItems(primaryKeys, [data]);

    fnHelper.maskRecord(currentModel, data);

    res.json({
      data
    });
  };

  return fnHelper.safeHandler(getOne);
};
