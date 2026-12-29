// The label of a referenced record: which fields of each model name its items.
//
// The legacy UI sent them in the `AM-Ref-Fields` header ({ model_slug: 'firstname lastname' }) and
// the connectors read whatever the browser asked for, so a user could read any field of any
// referenced model (even a model their role does not open, even a `select: false` field).
// Here the header is rebuilt on the server, whatever the browser sent: only the reference fields
// declared in the `modelSettings` option, or guessed by the zero-config, can be read.
const { effectiveSettings } = require('../app/declared');

module.exports = ({ conf, api }) => {
  // -> { model_slug: 'field1 field2' }, without the models that have no reference field
  const compute = () => {
    const refFields = {};
    conf.models.forEach(modelConfig => {
      const settings = effectiveSettings(conf, api, modelConfig);
      // Neither a hidden field (not described) nor a masked one: its value would show in the label
      const paths = (api.getModelProperties(modelConfig.model) || [])
        .filter(property => !['masked', 'reveal'].includes(property.access))
        .map(property => property.path);
      const fields = (Array.isArray(settings.reference_fields) ? settings.reference_fields : [])
        .filter(field => typeof field === 'string' && paths.includes(field));
      if (fields.length) {
        refFields[modelConfig.slug] = fields.join(' ');
      }
    });
    return refFields;
  };

  // The configuration does not change while the app runs: computed once
  let cached = null;

  // Replaces what the browser sent
  const enforce = (req, res, next) => {
    if (!cached) {
      cached = compute();
    }
    req.headers['am-ref-fields'] = { ...cached };
    next();
  };

  return {
    compute,
    enforce
  };
};
