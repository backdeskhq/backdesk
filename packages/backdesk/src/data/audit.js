// Audit trail: the server writes a `feed` entry after each successful create, update,
// delete and action, with the legacy feed item shape (the legacy trusted the browser to post it).
const brand = require('../brand');

const REF_MAX = 190;
const MAX_ITEM_IDS = 500;

// `feed` entries are looked up by model and by item:
//   "<model>:<item id>" for an entry about one item, "<model>:*" for several items
const feedRef = (modelSlug, itemIds) => {
  const ids = Array.isArray(itemIds) ? itemIds : [];
  if (ids.length === 1) {
    const ref = `${modelSlug}:${ids[0]}`;
    if (ref.length <= REF_MAX) {
      return ref;
    }
  }
  return `${modelSlug}:*`;
};

const feedRefsForItem = (modelSlug, itemId) => {
  const refs = [`${modelSlug}:*`];
  const ref = `${modelSlug}:${itemId}`;
  if (ref.length <= REF_MAX) {
    refs.push(ref);
  }
  return refs;
};

const feedPrefix = modelSlug => `${modelSlug}:`;

module.exports = ({ store }) => {
  // entry = { type: 'create'|'update'|'delete'|'action'|'reveal', model_slug, item_ids, user_id?, action_code?, fields?, agent? }
  const write = async entry => {
    const itemIds = (Array.isArray(entry.item_ids) ? entry.item_ids : [])
      .filter(id => id !== null && typeof id !== 'undefined')
      .map(String)
      .slice(0, MAX_ITEM_IDS);

    if (!entry.model_slug || !itemIds.length) {
      return null;
    }

    const data = {
      user_id: entry.user_id || null,
      type: entry.type,
      model_slug: entry.model_slug,
      item_ids: itemIds,
      mentioned_users: [],
      subscribed_users: [],
      comments: [],
      reactions: []
    };
    if (entry.type === 'action') {
      data.action_code = entry.action_code;
    }
    // The names of the fields that were changed, or whose masked value was revealed: never a value
    if (['update', 'reveal'].includes(entry.type) && Array.isArray(entry.fields)) {
      data.fields = entry.fields.map(String).slice(0, 200);
    }
    if (entry.agent) {
      data.agent = {
        key_id: entry.agent.key_id ? String(entry.agent.key_id) : null,
        name: entry.agent.name ? String(entry.agent.name) : 'Agent'
      };
    }

    return store.insert('feed', data, { ref: feedRef(entry.model_slug, itemIds) });
  };

  // Never let the audit trail break the request it describes
  const safeWrite = entry => {
    return write(entry).catch(e => {
      console.warn(`${brand.logPrefix} Unable to write the audit entry:`, e && e.message);
      return null;
    });
  };

  // Express middleware: runs `build(req, body)` once the handler answered successfully and
  // writes the entry before the response is sent.
  const after = build => (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = body => {
      if (res.statusCode >= 400) {
        return originalJson(body);
      }
      let entry = null;
      try {
        entry = build(req, body);
      }
      catch(e) {
        entry = null;
      }
      if (!entry) {
        return originalJson(body);
      }
      safeWrite({ ...entry, user_id: req.bd.user._id }).then(() => originalJson(body));
      return res;
    };
    next();
  };

  return {
    write,
    safeWrite,
    after
  };
};

module.exports.feedRef = feedRef;
module.exports.feedRefsForItem = feedRefsForItem;
module.exports.feedPrefix = feedPrefix;
