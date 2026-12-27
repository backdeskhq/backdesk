// Dashboards, overview pages and their charts, read-only: they come from the `dashboards` and
// `modelSettings` options (src/app/declared.js, src/app/blocks.js). Nothing is stored.
const blocks = require('./blocks');
const brand = require('../brand');
const { str } = require('../utils');

module.exports = ({ conf }) => {
  const notAuthorized = res => res.status(403).json({ code: 'not_authorized', message: 'Not authorized' });

  // Dashboards ---------------------------------------------------------------------------

  const findDashboard = idOrSlug => {
    const value = str(idOrSlug, 200);
    return conf.dashboards.find(dashboard => dashboard._id === value || dashboard.slug === value) || null;
  };

  const formatDashboard = dashboard => ({
    _id: dashboard._id,
    name: dashboard.name,
    slug: dashboard.slug,
    order: dashboard.order
  });

  const getDashboards = async (req, res) => {
    res.json({
      dashboards: conf.dashboards
        .filter(dashboard => req.bd.perms.canAccessDashboard(dashboard.slug))
        .map(formatDashboard)
    });
  };

  const getDashboard = async (req, res) => {
    const dashboard = findDashboard(req.params.id_or_slug);
    if (!dashboard) {
      return res.status(404).json({});
    }
    if (!req.bd.perms.canAccessDashboard(dashboard.slug)) {
      return notAuthorized(res);
    }
    res.json({ dashboard: { _id: dashboard._id, name: dashboard.name, slug: dashboard.slug } });
  };

  // Grid: the blocks of a dashboard, or of the overview page of a model ------------------

  const getGrid = async (req, res) => {
    const section = req.params.section;
    const sectionId = str(req.params.section_id, 200);

    if (section === 'model_overview') {
      if (!conf.models.some(m => m.slug === sectionId)) {
        return res.json({ blocks: [] });
      }
      if (!req.bd.perms.canAccessModel(sectionId)) {
        return notAuthorized(res);
      }
      const declared = conf.modelSettings.get(sectionId);
      return res.json({ blocks: declared ? declared.overview : [] });
    }

    if (section === 'dashboard') {
      const dashboard = findDashboard(sectionId);
      if (!dashboard) {
        return res.json({ blocks: [] });
      }
      if (!req.bd.perms.canAccessDashboard(dashboard.slug)) {
        return notAuthorized(res);
      }
      return res.json({ blocks: dashboard.blocks });
    }

    res.json({ blocks: [] });
  };

  // Charts: the `query` function of a block, run for whoever can see the block -------------

  // A chart is reached through its dashboard (or the overview of its model): seeing one is
  // what allows to run its queries. The function itself is the code of the host app.
  const canRun = (req, entry) => {
    if (entry.dashboard) {
      return req.bd.perms.canAccessDashboard(entry.dashboard);
    }
    return req.bd.perms.canAccessModel(entry.model);
  };

  // Charts declared with `cache: <seconds>`: one result for everybody, by block, period and
  // record. A query that is already running is awaited, not started again.
  const MAX_CACHED = 1000;
  const cached = new Map();

  const runCached = (entry, context) => {
    if (!entry.cacheSeconds) {
      return entry.query(context);
    }
    const key = `${entry.id}|${context.timeframe || ''}|${context.record ? context.record.id : ''}`;
    const hit = cached.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.promise;
    }
    const promise = Promise.resolve().then(() => entry.query(context));
    cached.set(key, { promise, expiresAt: Date.now() + (entry.cacheSeconds * 1000) });
    // A failed query is not kept
    promise.catch(() => {
      if (cached.get(key) && cached.get(key).promise === promise) {
        cached.delete(key);
      }
    });
    // Oldest entries first out (a Map keeps the order of insertion)
    while (cached.size > MAX_CACHED) {
      cached.delete(cached.keys().next().value);
    }
    return promise;
  };

  // POST /blocks/:id/query { timeframe?, record_id? } -> { chart }
  const runQuery = async (req, res) => {
    const entry = conf.queries.get(str(req.params.id, 64));
    if (!entry) {
      return res.status(404).json({ code: 'not_found', message: 'Unknown chart' });
    }
    if (!canRun(req, entry)) {
      return notAuthorized(res);
    }

    const body = req.body || {};
    const context = {
      user: {
        _id: req.bd.user._id,
        email: req.bd.user.email,
        firstname: req.bd.user.firstname || '',
        lastname: req.bd.user.lastname || '',
        role: req.bd.role_key
      },
      // The choice of the day / week / month / year selector of a line or bar chart
      // (only line and bar charts have a period)
      timeframe: entry.defaultTimeframe && blocks.TIMEFRAMES.includes(body.timeframe) ? body.timeframe : entry.defaultTimeframe,
      // Overview pages: the record that is displayed
      record: null
    };
    if (entry.model && (typeof body.record_id === 'string' || typeof body.record_id === 'number') && String(body.record_id).length <= 200) {
      context.record = { model: entry.model, id: String(body.record_id) };
    }

    let value;
    try {
      value = await runCached(entry, context);
    }
    catch(e) {
      console.error(`${brand.logPrefix} The query of the chart ${entry.id} failed:`, e && e.stack ? e.stack : e);
      return res.status(500).json({ code: 'query_failed', message: 'The query of this chart failed (see the logs of the server)' });
    }

    try {
      res.json({ chart: blocks.formatResult(entry.type, value) });
    }
    catch(e) {
      if (!(e instanceof blocks.ResultError)) {
        throw e;
      }
      const message = `A "${entry.type}" chart expects ${blocks.EXPECTED[entry.type]}: ${e.message}`;
      console.warn(`${brand.logPrefix} Chart ${entry.id}: ${message}`);
      res.status(500).json({ code: 'invalid_result', message });
    }
  };

  return {
    getDashboards,
    getDashboard,
    getGrid,
    runQuery
  };
};
