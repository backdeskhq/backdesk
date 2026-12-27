module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const deleteSome = async (req, res) => {
    const modelName = req.params.model;
    const itemIds = req.body ? req.body.ids : null;

    if (!Array.isArray(itemIds) || !itemIds.length) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    let deletedCount;
    try {
      const whereClause = fnHelper.getModelWhereClause(currentModel, itemIds);
      deletedCount = await currentModel.destroy({ where: whereClause });
    }
    catch(e) {
      const errorObject = fnHelper.buildError(e, 'An error occured when deleting the items');
      return res.status(403).json(errorObject);
    }

    res.json({ deletedCount });
  };

  return fnHelper.safeHandler(deleteSome);
};
