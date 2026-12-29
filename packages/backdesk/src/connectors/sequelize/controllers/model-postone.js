const _ = require('lodash');
const compositeHelper = require('../helpers/composite');
const fields = require('../../../fields');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const postOne = async (req, res) => {
    const modelName = req.params.model;
    const data = req.body ? req.body.data : null;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !_.isPlainObject(data)) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Only the fields at the `write` level are written from the panel (src/fields.js)
    const unwritable = fields.findUnwritable(fnHelper.getFieldAccess(currentModel), data);
    if (unwritable !== null) {
      return res.status(403).json({ message: `The field "${unwritable}" cannot be written` });
    }

    // Get model primary keys
    const primaryKeys = fnHelper.getModelPrimaryKeys(currentModel);
    const idField = fnHelper.getModelIdField(currentModel);

    // Only the attributes of the model are saved
    const cleanData = _.pick(data, fnHelper.getAttributeNames(currentModel));

    let newSavedItem;
    try {
      newSavedItem = await currentModel.create(cleanData);
    }
    catch(e) {
      const errorObject = fnHelper.buildError(e, 'An error occured when saving the item');
      return res.status(403).json(errorObject);
    }

    const newItem = newSavedItem.toJSON();

    // Annotate items
    compositeHelper.annotateItems(primaryKeys, [newItem]);

    res.json({
      data: {
        id: newItem[idField] // id and not _id to be generic
      }
    });
  };

  return fnHelper.safeHandler(postOne);
};
