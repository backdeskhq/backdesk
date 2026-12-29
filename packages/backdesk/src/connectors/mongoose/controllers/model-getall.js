const { intersection } = require('lodash');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getAll = async (req, res) => {
    const modelName = req.params.model;
    const segment = req.query.segment;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 200) : '';
    const filters = req.query.filters;
    const fieldsToFetch = req.headers['am-model-fields'] || [];
    const refFields = fnHelper.cleanRefFields(req.headers['am-ref-fields']);
    const inlineActions = req.headers['am-inline-actions'] || [];
    const fieldsToSearchIn = req.query.search_in_fields || [];
    const MAX_ROWS_PER_PAGE = 1000; // the highest value of the rows per page selector of the UI
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const rowsPerPage = Math.min(Math.max(parseInt(req.query.rows, 10) || 10, 1), MAX_ROWS_PER_PAGE);
    const defaultOrdering = [ ['_id', 'desc'] ];
    const order = req.query.order || null;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    // Model actions
    const currentModelActions = fnHelper.getModelActions(modelName);

    // Get model properties
    const keys = fnHelper.getModelProperties(currentModel);

    // Ordering config
    const orderConfig = fnHelper.validateOrderStructure(order, currentModel) ? order : defaultOrdering;
    const orderSafe = fnHelper.getCleanOrderStructure(orderConfig);

    // Construct default fields to fetch
    let fieldsToFetchSafe = keys
      .filter(key => !key.path.includes('.'))
      .map(key => key.path);

    // If we get specific fields to display
    if (Array.isArray(fieldsToFetch) && fieldsToFetch.length > 0) {
      const flatKeys = keys.map(key => key.path);
      const validKeys = intersection(fieldsToFetch, flatKeys);
      if (validKeys.length > 0) {
        fieldsToFetchSafe = validKeys;
      }
    }

    // Construct default fields to search in (only String type)
    const searchablePaths = fnHelper.getSchemaPaths(currentModel);
    const defaultFieldsToSearchIn = keys
      .filter(key => ['String'].includes(key.type) && searchablePaths.includes(key.path))
      .map(key => key.path);
    // User provided: only the paths of the schema are kept
    const validFieldsToSearchIn = fnHelper.keepValidFieldPaths(currentModel, fieldsToSearchIn);
    const fieldsToSearchInSafe = validFieldsToSearchIn.length ? validFieldsToSearchIn : defaultFieldsToSearchIn;

    // Build ref fields for the model (for mongoose population purpose)
    const fieldsToPopulate = fnHelper.getFieldsToPopulate(keys, fieldsToFetchSafe, refFields);

    const queriesArray = [];

    // Search -----------------------------------------------------------------------------

    if (search) {
      const searchQuery = fnHelper.constructSearch(search, fieldsToSearchInSafe, fieldsToPopulate);
      // Also the documents whose referenced document (as the list shows it) matches
      try {
        searchQuery.$or.push(...await fnHelper.constructReferenceSearch(search, keys, fieldsToPopulate));
      }
      catch(e) {
        return res.status(403).json({ message: e.message });
      }
      queriesArray.push(searchQuery);
    }

    // Filters ----------------------------------------------------------------------------

    if (filters) {
      try {
        fnHelper.assertFiltersAllowed(currentModel, filters);
      }
      catch(e) {
        return res.status(403).json({ message: e.message });
      }
      const filtersQuery = fnHelper.constructQuery(filters, currentModel);
      if (filtersQuery) {
        queriesArray.push(filtersQuery);
      }
    }

    // Segments ---------------------------------------------------------------------------

    if (segment && segment.type === 'code' && segment.data) {
      const modelSegment = fnHelper.getModelSegment(modelName, segment.data);
      if (modelSegment) {
        queriesArray.push(modelSegment.query);
      }
    }

    const findParams = queriesArray.length ? { $and: queriesArray } : {};

    const findQuery = currentModel
      .find(findParams)
      .select(fieldsToFetchSafe)
      .populate(fieldsToPopulate)
      .sort(orderSafe)
      .skip(rowsPerPage * (page - 1))
      .limit(rowsPerPage)
      .lean();

    const countQuery = queriesArray.length
      ? currentModel.countDocuments(findParams)
      : currentModel.estimatedDocumentCount();

    let data;
    let dataCount;
    try {
      [data, dataCount] = await Promise.all([findQuery, countQuery]);
    }
    catch(e) {
      return res.status(403).json({ message: e.message });
    }

    const nbPage = Math.ceil(dataCount / rowsPerPage);

    // Make ref fields appeared as link in the dashboard
    const formattedData = data.map(item => {
      return fnHelper.refFields(item, fieldsToPopulate);
    });

    // Inline actions button
    const _inlineActions = Array.isArray(inlineActions)
      ? currentModelActions.filter(action => inlineActions.includes(action.code))
      : [];
    if (_inlineActions.length) {
      formattedData.forEach(item => {
        item._am_inline_actions = _inlineActions
          .filter(action => typeof action.filter === 'undefined' || action.filter(item))
          .map(action => action.code);
      });
    }

    // The masked values stay here (after the filters of the inline actions, which are code of the host app)
    formattedData.forEach(item => fnHelper.maskRecord(currentModel, item));

    res.json({
      data: formattedData,
      count: dataCount,
      pagination: {
        current: page,
        count: nbPage,
        rows_per_page: rowsPerPage
      }
    });
  };

  return getAll;
};
