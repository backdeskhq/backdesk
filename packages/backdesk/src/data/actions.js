// Actions (ex adminmate-express-core/src/controllers/actions.js)
module.exports = (_conf, api, audit) => {
  const fnHelper = require('./helpers')(_conf);

  // Find an action config by model slug and action code
  const findAction = (modelSlug, actionCode) => {
    const matchingModel = fnHelper.getModel(modelSlug);
    if (!matchingModel || !matchingModel.actions || !Array.isArray(matchingModel.actions)) {
      return null;
    }

    const matchingAction = matchingModel.actions.find(action => action.code === actionCode);
    if (!matchingAction || !matchingAction.handler || typeof matchingAction.handler !== 'function') {
      return null;
    }

    return matchingAction;
  };

  // Execute an action handler and resolve with { ok, json }
  // `attrs` = { ids, data, whereClause, agent? }
  const executeAction = (modelSlug, actionCode, attrs) => {
    return new Promise(resolve => {
      const matchingAction = findAction(modelSlug, actionCode);
      if (!matchingAction) {
        return resolve({ ok: false, json: { message: 'Invalid action' } });
      }

      let settled = false;
      const settle = (ok, json) => {
        if (settled) {
          return;
        }
        settled = true;
        resolve({ ok, json: json || {} });
      };

      try {
        const maybePromise = matchingAction.handler(
          attrs,
          json => settle(true, json),
          json => settle(false, json)
        );
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(e => settle(false, { message: e && e.message ? e.message : 'Action failed' }));
        }
      }
      catch(e) {
        settle(false, { message: e && e.message ? e.message : 'Action failed' });
      }
    });
  };

  const getMatching = async (req, res) => {
    const modelSlug = req.params.model;
    const items = req.query.ids || '';
    const target = req.query.target || '';

    if (!items || typeof items !== 'string' || !target || !['item', 'bulk'].includes(target)) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const currentModel = fnHelper.getModelObject(modelSlug);
    if (!currentModel || !items) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Model permissions are mandatory here
    if (!req.modelPermData) {
      return res.status(403).json({ code: 'not_authorized' });
    }

    // Get model options
    const currentModelOptions = fnHelper.getModelOptions(modelSlug);
    const authorizedToDeleteRegardingOptions = currentModelOptions && currentModelOptions.canDelete === true;
    const authorizedToDelete = req.modelPermData.can_delete === true;

    const actionsList = [];

    // Add export ability
    if (target === 'bulk') {
      actionsList.push({
        label: 'Export CSV',
        code: 'export_csv'
      });
    }

    if (authorizedToDeleteRegardingOptions && authorizedToDelete) {
      actionsList.push({
        label: target === 'item' ? 'Delete' : 'Delete selected',
        code: 'delete'
      });
    }

    const canUseActions = Array.isArray(req.modelPermData.can_use_actions) ? req.modelPermData.can_use_actions : [];
    const currentModelActions = fnHelper.getModelActions(modelSlug, canUseActions);
    if (!currentModelActions || currentModelActions.length === 0) {
      return res.json({ list: actionsList });
    }

    // Ids list
    const itemsArray = items.split(',').slice(0, 1000);

    // Get corresponding items
    // Whole items, hidden and masked fields included: they only go to the `filter` functions of the host app
    const itemsDB = await api.modelGetIn(modelSlug, itemsArray, { whole: true });

    if (!itemsDB) {
      return res.json({ list: actionsList });
    }

    // Filter by target. The config objects are copied: the legacy mutated the shared
    // config (`passFilter`), which leaked from one request to the other.
    const actionsFilteredByTarget = currentModelActions
      .filter(sa => {
        const isStringAndValid = typeof sa.target === 'string' && sa.target === target;
        const isArrayAndValid = Array.isArray(sa.target) && sa.target.includes(target);
        return isStringAndValid || isArrayAndValid;
      })
      .map(sa => ({ config: sa, passFilter: true }));

    itemsDB.forEach(item => {
      actionsFilteredByTarget.forEach(entry => {
        // If the filter do not pass, remove the actions from the list
        if (typeof entry.config.filter === 'function' && entry.config.filter(item) === false) {
          entry.passFilter = false;
        }
      });
    });

    // We only keep valid actions
    const finalActions = actionsFilteredByTarget
      .filter(entry => entry.passFilter === true)
      .map(entry => {
        const action = { ...entry.config, passFilter: true };
        delete action.handler;
        delete action.filter;
        return action;
      });

    // If there is both the native delete action and other actions, add a separator
    if (actionsList.length && finalActions.length) {
      actionsList.unshift({ type: 'separator' });
    }

    res.json({
      list: [
        ...finalActions,
        ...actionsList
      ]
    });
  };

  const getExecute = async (req, res) => {
    const modelSlug = req.params.model;
    const caCode = req.params.ca;
    const body = req.body || {};

    const currentModel = fnHelper.getModelObject(modelSlug);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const matchingAction = findAction(modelSlug, caCode);
    if (!matchingAction) {
      return res.status(403).json({ message: 'Invalid model' });
    }

    if (!Array.isArray(body.item_ids) || !body.item_ids.length) {
      return res.status(403).json({ message: 'Invalid request' });
    }
    const itemIds = body.item_ids.map(String).slice(0, 1000);

    // Construct where clause
    const whereClause = api.getModelWhereClause(currentModel, itemIds);

    const execution = await executeAction(modelSlug, caCode, {
      ids: itemIds,
      data: body.data,
      whereClause,
      user: {
        _id: req.bd.user._id,
        email: req.bd.user.email,
        firstname: req.bd.user.firstname,
        lastname: req.bd.user.lastname
      }
    });

    if (!execution.ok) {
      return res.status(403).json(execution.json);
    }

    await audit.safeWrite({
      type: 'action',
      model_slug: modelSlug,
      item_ids: itemIds,
      action_code: caCode,
      user_id: req.bd.user._id
    });

    res.json(execution.json);
  };

  return {
    findAction,
    executeAction,
    getMatching,
    getExecute
  };
};
