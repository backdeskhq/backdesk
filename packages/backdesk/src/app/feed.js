// Collaboration feed (ex adminmate-api `feed.js`, security-fixed version, without env).
// Audit entries (create / update / delete / action) are written by the server
// (src/data/audit.js); the browser only posts conversations (`thread`).
//
//   feed        ref = "<model>:<item id>" | "<model>:*"   (see audit.js)
//   feed_inbox  ref = user id, { unread: [activity ids] }  -> the "updates" of a user
const lodash = require('lodash');
const { feedRef, feedRefsForItem, feedPrefix } = require('../data/audit');
const { str, strArray, isPlainObject, randomId, nowIso } = require('../utils');

const PAGE_SIZE = 20;
// A filtered page (mentions, discussions, one teammate…) walks the feed until it is full:
// 500 entries at a time, 100,000 at most
const SCAN_CHUNK = 500;
const SCAN_MAX = 100000;
const MAX_CONTENT_LENGTH = 5000;
const MAX_INBOX = 200;
const DATA_TYPES = ['create', 'update', 'delete', 'action', 'reveal'];
const LAST_SEEN_SECTIONS = ['all', 'data', 'discussions', 'mentions'];

module.exports = ({ conf, store, auth }) => {
  const modelExists = slug => conf.models.some(m => m.slug === slug);

  const notAuthorized = res => res.status(403).json({ code: 'not_authorized', message: 'Not authorized' });

  // Users, as shown in the feed ---------------------------------------------------------

  const loadUsers = async () => {
    const users = await auth.listUsers();
    const map = new Map();
    users.forEach(user => {
      map.set(user._id, {
        _id: user._id,
        firstname: user.firstname || '',
        lastname: user.lastname || '',
        thumbnail: user.thumbnail || null
      });
    });
    return map;
  };

  const populateUser = (userId, users, agent) => {
    if (userId && users.has(userId)) {
      return users.get(userId);
    }
    if (!userId && agent) {
      // Action run by an AI agent without human approval
      return { _id: `agent:${agent.key_id || ''}`, firstname: agent.name || 'Agent', lastname: '', thumbnail: null, is_agent: true };
    }
    return { _id: userId || null, firstname: 'Deleted', lastname: 'user', thumbnail: null };
  };

  const populateComment = (comment, users) => ({
    ...comment,
    user_id: populateUser(comment.user_id, users)
  });

  const populate = (activity, users) => ({
    ...activity,
    user_id: populateUser(activity.user_id, users, activity.agent),
    comments: (activity.comments || []).map(comment => populateComment(comment, users))
  });

  // Inbox -------------------------------------------------------------------------------

  const getInbox = async userId => {
    const doc = await store.findOne('feed_inbox', { ref: userId });
    return doc || null;
  };

  const addToInbox = async (userId, activityId) => {
    const inbox = await getInbox(userId);
    if (!inbox) {
      await store.insert('feed_inbox', { unread: [activityId] }, { ref: userId });
      return;
    }
    const unread = [activityId, ...(inbox.unread || []).filter(id => id !== activityId)].slice(0, MAX_INBOX);
    await store.update('feed_inbox', inbox._id, { unread });
  };

  const removeFromInbox = async (userId, activityId) => {
    const inbox = await getInbox(userId);
    if (inbox && (inbox.unread || []).includes(activityId)) {
      await store.update('feed_inbox', inbox._id, { unread: inbox.unread.filter(id => id !== activityId) });
    }
  };

  const removeFromAllInboxes = async activity => {
    const subscribers = (activity.subscribed_users || []).map(su => su.user_id);
    for (const userId of subscribers) {
      await removeFromInbox(userId, activity._id);
    }
  };

  // Reading -----------------------------------------------------------------------------

  // An entry about a model the user cannot access is never shown
  const canSee = (req, activity) => req.bd.perms.canAccessModel(activity.model_slug);

  const hasUpdatesFor = (activity, userId) => {
    return (activity.subscribed_users || []).some(su => {
      return su.user_id === userId && su.has_new_updates === true && su.is_following !== false;
    });
  };

  // Walk the feed from the newest entry, in chunks, keeping what `keep` accepts
  const scan = async (query, keep, skip, take) => {
    const results = [];
    let offset = 0;
    let skipped = 0;
    while (offset < SCAN_MAX && results.length < take) {
      const chunk = await store.find('feed', { ...query, order: 'desc', limit: SCAN_CHUNK, offset });
      for (const activity of chunk) {
        if (!keep(activity)) {
          continue;
        }
        if (skipped < skip) {
          skipped += 1;
          continue;
        }
        results.push(activity);
        if (results.length >= take) {
          break;
        }
      }
      if (chunk.length < SCAN_CHUNK) {
        break;
      }
      offset += SCAN_CHUNK;
    }
    return results;
  };

  const getMultiple = async (req, res) => {
    const currentUserId = req.bd.user._id;
    const model = str(req.query.model, 200);
    const modelItemId = str(req.query.model_item_id, 200);
    const section = str(req.query.section, 30);
    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 1000);
    const teammates = typeof req.query.teammates === 'string' && req.query.teammates
      ? req.query.teammates.split(',').map(id => id.trim()).filter(Boolean).slice(0, 100)
      : null;

    // The whole feed needs the collaboration section; the activity of an item only needs its model
    if (model) {
      if (!req.bd.perms.canAccessModel(model)) {
        return notAuthorized(res);
      }
    }
    else if (!req.bd.perms.hasSection('collaboration')) {
      return notAuthorized(res);
    }

    // Update last seen date
    if (page === 1 && LAST_SEEN_SECTIONS.includes(section)) {
      const lastSeen = isPlainObject(req.bd.user.feed_last_seen) ? req.bd.user.feed_last_seen : {};
      await store.update('user', currentUserId, { feed_last_seen: { ...lastSeen, [section]: nowIso() } });
    }

    const users = await loadUsers();
    const skip = (page - 1) * PAGE_SIZE;

    const matches = activity => {
      if (!canSee(req, activity)) {
        return false;
      }
      if (model && activity.model_slug !== model) {
        return false;
      }
      if (modelItemId && !(activity.item_ids || []).includes(modelItemId)) {
        return false;
      }
      if (section === 'data' && !DATA_TYPES.includes(activity.type)) {
        return false;
      }
      if (section === 'discussions' && activity.type !== 'thread') {
        return false;
      }
      if (section === 'mentions' && !(activity.mentioned_users || []).includes(currentUserId)) {
        return false;
      }
      if (teammates && !teammates.includes(activity.user_id)) {
        return false;
      }
      return true;
    };

    let activities;
    if (section === 'updates') {
      // The conversations the user follows that have something new
      const inbox = await getInbox(currentUserId);
      const loaded = [];
      for (const activityId of ((inbox && inbox.unread) || []).slice(0, MAX_INBOX)) {
        const activity = await store.get('feed', activityId);
        if (activity && hasUpdatesFor(activity, currentUserId) && matches(activity)) {
          loaded.push(activity);
        }
      }
      activities = lodash.orderBy(loaded, ['created_date'], ['desc']).slice(skip, skip + PAGE_SIZE);
    }
    else {
      const query = {};
      if (model && modelItemId) {
        query.refIn = feedRefsForItem(model, modelItemId);
      }
      else if (model) {
        query.refPrefix = feedPrefix(model);
      }
      activities = await scan(query, matches, skip, PAGE_SIZE);
    }

    res.json({ activities: activities.map(activity => populate(activity, users)) });
  };

  const getUpdates = async (req, res) => {
    const user = req.bd.user;
    const lastSeen = isPlainObject(user.feed_last_seen) ? user.feed_last_seen : {};
    const since = section => new Date(lastSeen[section] || user.created_date).getTime();
    const seen = {
      all: since('all'),
      data: since('data'),
      discussions: since('discussions'),
      mentions: since('mentions')
    };

    const oldest = Math.min(seen.all, seen.data, seen.discussions, seen.mentions);
    const recent = (await store.find('feed', { updatedAfter: new Date(oldest), order: 'desc', limit: 1000 }))
      .filter(activity => canSee(req, activity));

    const updatedAfter = (activity, time) => new Date(activity.updated_date).getTime() > time;

    const inbox = await getInbox(user._id);

    res.json({
      count: {
        updates: inbox && Array.isArray(inbox.unread) ? inbox.unread.length : 0,
        mentions: recent.filter(a => (a.mentioned_users || []).includes(user._id) && updatedAfter(a, seen.mentions)).length,
        all: recent.filter(a => updatedAfter(a, seen.all)).length,
        data: recent.filter(a => DATA_TYPES.includes(a.type) && updatedAfter(a, seen.data)).length,
        discussions: recent.filter(a => a.type === 'thread' && updatedAfter(a, seen.discussions)).length
      }
    });
  };

  // Writing -----------------------------------------------------------------------------

  // Only ids of real users, without duplicates
  const cleanMentions = async value => {
    const ids = lodash.uniq(strArray(value, 50, 40));
    if (!ids.length) {
      return [];
    }
    const users = await loadUsers();
    return ids.filter(id => users.has(id));
  };

  const postOne = async (req, res) => {
    const currentUserId = req.bd.user._id;
    const body = req.body || {};

    // create / update / delete / action entries are written by the server itself:
    // what a browser posts about them is ignored, it cannot forge the audit trail.
    if (body.type !== 'thread') {
      return res.json({});
    }

    const modelSlug = str(body.model_slug, 200);
    const itemIds = strArray(body.item_ids, 100, 200);
    const content = typeof body.thread_content === 'string' ? body.thread_content.trim().slice(0, MAX_CONTENT_LENGTH) : '';

    if (!modelExists(modelSlug) || !itemIds.length || !content) {
      return res.status(403).json({ message: 'Unable to save the activity' });
    }
    if (!req.bd.perms.canAccessModel(modelSlug)) {
      return notAuthorized(res);
    }

    // Subscribe the author of the thread, and the people who are mentioned
    const mentionedUsers = await cleanMentions(body.mentioned_users);
    const subscribedUsers = [{ user_id: currentUserId, has_new_updates: false, is_following: true }];
    mentionedUsers
      .filter(userId => userId !== currentUserId)
      .forEach(userId => {
        subscribedUsers.push({ user_id: userId, has_new_updates: true, is_following: true });
      });

    const activity = await store.insert('feed', {
      user_id: currentUserId,
      type: 'thread',
      model_slug: modelSlug,
      item_ids: itemIds,
      thread_content: content,
      mentioned_users: mentionedUsers,
      subscribed_users: subscribedUsers,
      comments: [],
      reactions: []
    }, { ref: feedRef(modelSlug, itemIds) });

    for (const subscriber of subscribedUsers) {
      if (subscriber.has_new_updates) {
        await addToInbox(subscriber.user_id, activity._id);
      }
    }

    res.json({ activity: populate(activity, await loadUsers()) });
  };

  const markHasSeen = async (req, res) => {
    const currentUserId = req.bd.user._id;
    const activity = await store.get('feed', str((req.body || {}).activity_id, 40));

    if (!activity || !canSee(req, activity)) {
      return res.status(403).json({});
    }

    const subscribedUsers = (activity.subscribed_users || []).map(su => {
      return su.user_id === currentUserId ? { ...su, has_new_updates: false } : su;
    });
    // Reading is not an update: `updated_date` is kept
    await store.update('feed', activity._id, { subscribed_users: subscribedUsers }, { touch: false });
    await removeFromInbox(currentUserId, activity._id);

    res.json({});
  };

  const cleanEmoji = reaction => {
    const code = isPlainObject(reaction) ? str(reaction.emoji_code, 50) : '';
    return code || null;
  };

  const putOne = async (req, res) => {
    const currentUserId = req.bd.user._id;
    const data = (req.body || {}).data;

    if (!isPlainObject(data) || typeof data.type !== 'string') {
      return res.status(403).json({});
    }

    const activity = await store.get('feed', req.params.activity_id);
    if (!activity || !canSee(req, activity)) {
      return res.status(403).json({});
    }

    const comments = Array.isArray(activity.comments) ? activity.comments : [];
    const reactions = Array.isArray(activity.reactions) ? activity.reactions : [];
    const commentId = str(data.comment_id, 40);

    // Add reaction ---------------------------------------------------

    if (data.type === 'add-reaction') {
      const emojiCode = cleanEmoji(data.reaction);
      if (!emojiCode) {
        return res.status(403).json({});
      }
      if (!reactions.some(r => r.user_id === currentUserId && r.emoji_code === emojiCode)) {
        reactions.push({ _id: randomId(), user_id: currentUserId, emoji_code: emojiCode, created_date: nowIso() });
        await store.update('feed', activity._id, { reactions }, { touch: false });
      }
      return res.json({});
    }

    // Remove reaction (only one's own) --------------------------------

    if (data.type === 'remove-reaction') {
      const emojiCode = cleanEmoji(data.reaction);
      if (!emojiCode) {
        return res.status(403).json({});
      }
      await store.update('feed', activity._id, {
        reactions: reactions.filter(r => !(r.user_id === currentUserId && r.emoji_code === emojiCode))
      }, { touch: false });
      return res.json({});
    }

    // Add / remove comment reaction -----------------------------------

    if (data.type === 'add-comment-reaction' || data.type === 'remove-comment-reaction') {
      const emojiCode = cleanEmoji(data.reaction);
      const comment = comments.find(c => c._id === commentId);
      if (!emojiCode || !comment) {
        return res.status(403).json({});
      }
      const commentReactions = Array.isArray(comment.reactions) ? comment.reactions : [];
      if (data.type === 'add-comment-reaction') {
        if (!commentReactions.some(r => r.user_id === currentUserId && r.emoji_code === emojiCode)) {
          commentReactions.push({ _id: randomId(), user_id: currentUserId, emoji_code: emojiCode, created_date: nowIso() });
        }
        comment.reactions = commentReactions;
      }
      else {
        comment.reactions = commentReactions.filter(r => !(r.user_id === currentUserId && r.emoji_code === emojiCode));
      }
      await store.update('feed', activity._id, { comments }, { touch: false });
      return res.json({});
    }

    // Add comment ------------------------------------------------------

    if (data.type === 'comment') {
      const content = typeof data.comment === 'string' ? data.comment.trim().slice(0, MAX_CONTENT_LENGTH) : '';
      if (!content) {
        return res.status(403).json({});
      }

      const newComment = {
        _id: randomId(),
        user_id: currentUserId,
        comment: content,
        created_date: nowIso(),
        reactions: []
      };

      // Notify all subscribers that they have an update
      let subUsers = (activity.subscribed_users || []).map(su => ({ ...su, has_new_updates: true }));
      let mentionedUsers = activity.mentioned_users || [];

      // Current user management
      const matchCurrentUser = subUsers.find(su => su.user_id === currentUserId);
      if (matchCurrentUser) {
        matchCurrentUser.has_new_updates = false;
      }
      else {
        subUsers.push({ user_id: currentUserId, has_new_updates: false, is_following: true });
      }

      // Other users management (subscribers + mentioned)
      const newMentions = await cleanMentions(data.mentioned_users);
      newMentions.forEach(userId => {
        if (!subUsers.some(su => su.user_id === userId)) {
          subUsers.push({ user_id: userId, has_new_updates: userId !== currentUserId, is_following: true });
        }
      });
      mentionedUsers = lodash.uniq([...mentionedUsers, ...newMentions]);

      await store.update('feed', activity._id, {
        comments: [...comments, newComment],
        subscribed_users: subUsers,
        mentioned_users: mentionedUsers
      });

      for (const subscriber of subUsers) {
        if (subscriber.has_new_updates && subscriber.is_following !== false) {
          await addToInbox(subscriber.user_id, activity._id);
        }
      }
      await removeFromInbox(currentUserId, activity._id);

      return res.json({ comment: populateComment(newComment, await loadUsers()) });
    }

    // Delete comment (only its author) ---------------------------------

    if (data.type === 'delete-comment') {
      const comment = comments.find(c => c._id === commentId && c.user_id === currentUserId);
      if (!comment) {
        return res.status(403).json({ message: 'You can only delete your own comments' });
      }
      await store.update('feed', activity._id, {
        comments: comments.filter(c => c._id !== commentId)
      }, { touch: false });
      return res.json({});
    }

    res.json({});
  };

  // Delete a conversation and its comments (only its author)
  const deleteOne = async (req, res) => {
    const activity = await store.get('feed', req.params.activity_id);
    if (!activity || activity.type !== 'thread' || activity.user_id !== req.bd.user._id) {
      return res.status(403).json({ message: 'You can only delete your own conversations' });
    }
    await store.remove('feed', activity._id);
    await removeFromAllInboxes(activity);
    res.json({});
  };

  return {
    getMultiple,
    postOne,
    markHasSeen,
    getUpdates,
    putOne,
    deleteOne
  };
};
