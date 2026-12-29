const _ = require('lodash');
const fields = require('../../../fields');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const putOne = async (req, res) => {
    const modelName = req.params.model;
    const modelItemId = req.params.id;
    const data = req.body ? req.body.data : null;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !_.isPlainObject(data) || !['string', 'number'].includes(typeof modelItemId) || modelItemId === '') {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Only the fields at the `write` level are written from the panel (src/fields.js)
    const unwritable = fields.findUnwritable(fnHelper.getFieldAccess(currentModel), data);
    if (unwritable !== null) {
      return res.status(403).json({ message: `The field "${unwritable}" cannot be written` });
    }

    // Only the attributes of the model are saved
    const cleanData = _.pick(data, fnHelper.getAttributeNames(currentModel));

    if (Object.keys(cleanData).length) {
      try {
        const whereClause = fnHelper.getModelWhereClause(currentModel, [modelItemId]);
        await currentModel.update(cleanData, { where: whereClause });
        res.json({ data: cleanData });
      }
      catch(e) {
        const errorObject = fnHelper.buildError(e, 'Unable to update the model');
        res.status(403).json(errorObject);
      }
    }
    else {
      res.json({});
    }
  };

  return fnHelper.safeHandler(putOne);
};
