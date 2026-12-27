// Model config lookups (ex adminmate-express-core/src/helpers/functions.js)
module.exports = _conf => {
  const getModel = modelCode => {
    if (!modelCode || typeof modelCode !== 'string') {
      return null;
    }

    return _conf.models.find(m => m.slug === modelCode) || null;
  };

  const getModelObject = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.model;
  };

  const getModelOptions = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.options;
  };

  const getModelActions = (modelCode, onlyIn) => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    if (onlyIn && Array.isArray(onlyIn) && !onlyIn.includes('*')) {
      return currentModel.actions.filter(action => onlyIn.includes(action.code));
    }

    return currentModel.actions;
  };

  const getModelSegments = modelCode => {
    const currentModel = getModel(modelCode);
    if (!currentModel) {
      return null;
    }

    return currentModel.segments;
  };

  return {
    getModel,
    getModelObject,
    getModelOptions,
    getModelActions,
    getModelSegments
  };
};
