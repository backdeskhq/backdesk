const fields = require('../../../fields');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const putOne = async (req, res) => {
    const modelName = req.params.model;
    const modelItemId = req.params.id;
    const data = req.body && req.body.data;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel || !data || typeof data !== 'object' || Array.isArray(data)) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // The body is a list of fields to set, never an update document: a key such as
    // `$unset` or `$rename` is refused instead of being interpreted by MongoDB.
    const keys = Object.keys(data);
    if (keys.some(key => key.startsWith('$') || key.includes('\0'))) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Only the fields at the `write` level are written from the panel (src/fields.js)
    const unwritable = fields.findUnwritable(fnHelper.getFieldAccess(currentModel), data);
    if (unwritable !== null) {
      return res.status(403).json({ message: `The field "${unwritable}" cannot be written` });
    }

    if (!keys.length) {
      return res.json({});
    }

    try {
      const updated = await currentModel.findByIdAndUpdate(String(modelItemId), { $set: data }, { runValidators: true });
      if (!updated) {
        return res.status(403).json({ message: 'Item not found' });
      }
      res.json({ data });
    }
    catch(e) {
      const errorObject = fnHelper.buildError(e, 'Unable to update the model');
      res.status(403).json(errorObject);
    }
  };

  return putOne;
};
