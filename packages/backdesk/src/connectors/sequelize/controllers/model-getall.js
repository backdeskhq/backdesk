const { uniq, intersection } = require('lodash');
const compositeHelper = require('../helpers/composite');

module.exports = _conf => {
  const fnHelper = require('../helpers/functions')(_conf);

  const getAll = async (req, res) => {
    const query = req.query || {};
    const modelName = req.params.model;
    const segment = fnHelper.parseJson(query.segment, null);
    const search = typeof query.search === 'string' ? query.search.trim() : '';
    const filters = query.filters;
    const fieldsToFetch = fnHelper.getModelFieldsHeader(req);
    const refFields = fnHelper.getRefFieldsHeader(req);
    const inlineActions = fnHelper.getInlineActionsHeader(req);
    const fieldsToSearchIn = query.search_in_fields || [];
    const { page, rowsPerPage } = fnHelper.getPagination(query);
    const order = query.order || null;

    const currentModel = fnHelper.getModelObject(modelName);
    if (!currentModel) {
      return res.status(403).json({ message: 'Invalid request' });
    }

    const Op = fnHelper.getOp(currentModel);

    // Model actions
    const currentModelActions = fnHelper.getModelActions(modelName) || [];

    // Get model primary keys
    const primaryKeys = fnHelper.getModelPrimaryKeys(currentModel);

    // Get model properties
    const keys = fnHelper.getModelProperties(currentModel);

    // Ordering config: the given one when its fields are columns of the model, else the primary keys (desc)
    const orderSafe = fnHelper.getCleanOrderStructure(order, currentModel);

    // Construct default fields to fetch
    let fieldsToFetchSafe = keys
      .filter(key => !key.path.includes('.'))
      .map(key => key.path);

    // If we get specific fields to display
    if (fieldsToFetch.length > 0) {
      const flatKeys = keys.map(key => key.path);
      const validKeys = intersection(fieldsToFetch, flatKeys);
      if (validKeys.length > 0) {
        fieldsToFetchSafe = validKeys;
      }
    }

    // Build ref fields for the model (for sequelize include purpose)
    const includeConfig = fnHelper.getIncludeParams(currentModel, fieldsToFetchSafe, refFields);

    const queriesArray = [];

    // Search -----------------------------------------------------------------------------

    if (search) {
      const searchQuery = fnHelper.constructSearch(currentModel, search, fieldsToSearchIn);
      // Also the items whose referenced item (as the list shows it) matches
      const referenceQueries = await fnHelper.constructReferenceSearch(search, includeConfig);
      queriesArray.push(referenceQueries.length ? { [Op.or]: [searchQuery, ...referenceQueries] } : searchQuery);
    }

    // Filters ----------------------------------------------------------------------------

    const filtersQuery = fnHelper.constructQuery(currentModel, filters);
    if (filtersQuery) {
      queriesArray.push(filtersQuery);
    }

    // Segments ---------------------------------------------------------------------------

    if (segment && segment.type === 'code' && segment.data) {
      const segmentQuery = fnHelper.getSegmentQuery(fnHelper.getModelSegment(modelName, segment.data), currentModel);
      if (segmentQuery) {
        queriesArray.push(segmentQuery);
      }
    }

    const findParams = queriesArray.length ? { [Op.and]: queriesArray } : {};

    // Attributes to fetch (just to be sure primary keys are in)
    const attributes = uniq([...fieldsToFetchSafe, ...primaryKeys]);

    // Fetch data: the count is a query of its own, the includes are of no use for it
    const [rows, dataCount] = await Promise.all([
      currentModel.findAll({
        where: findParams,
        attributes,
        include: fnHelper.getSequelizeInclude(includeConfig),
        order: orderSafe,
        // Pagination
        offset: rowsPerPage * (page - 1),
        limit: rowsPerPage
      }),
      currentModel.count({ where: findParams })
    ]);

    // Format data for the admin dashboard: make ref fields appeared as link in the dashboard
    const formattedData = rows
      .map(item => item.toJSON())
      .map(item => fnHelper.refFields(item, includeConfig));

    // Annotate items
    compositeHelper.annotateItems(primaryKeys, formattedData);

    // Total result - not taking pagination in account
    const nbPage = Math.ceil(dataCount / rowsPerPage);

    // Inline actions button
    const _inlineActions = currentModelActions.filter(action => inlineActions.includes(action.code));
    if (_inlineActions.length) {
      formattedData.forEach(item => {
        item._am_inline_actions = _inlineActions
          .filter(action => typeof action.filter !== 'function' || action.filter(item))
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

  return fnHelper.safeHandler(getAll);
};
