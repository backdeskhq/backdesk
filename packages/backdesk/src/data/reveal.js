// POST /models/:model/:id/reveal: the value of a masked field of one record.
//
//   { field, password }   or   { field, code }   ->   { value }
//
// Only for a field declared `access: 'reveal'` in the `modelSettings` option, only for an admin,
// and only after they confirmed who they are: their password, or a sign-in code sent by email
// (POST /auth/code) when they have no password. Every reveal is written in the audit trail
// (who, which field of which record), never the value.
const _ = require('lodash');
const fields = require('../fields');

const MESSAGES = {
  confirmation_unavailable: 'Your account has no password nor sign-in code to confirm who you are',
  too_many_attempts: 'Too many attempts, please retry in 15 minutes',
  invalid_confirmation: 'Wrong password or code'
};

// What JSON can carry: a text for bytes, an ObjectId or a date
const toJsonValue = value => {
  if (Buffer.isBuffer(value)) {
    return value.toString('base64');
  }
  if (value && typeof value === 'object' && typeof value.toHexString === 'function') {
    return value.toHexString();
  }
  return typeof value === 'undefined' ? null : value;
};

module.exports = ({ conf, api, auth, audit }) => {
  const reveal = async (req, res) => {
    const modelSlug = req.params.model;
    const itemId = String(req.params.id);
    const body = req.body || {};
    const field = typeof body.field === 'string' ? body.field : '';

    const modelConfig = conf.models.find(m => m.slug === modelSlug && !!m.model);
    if (!modelConfig || !field) {
      return res.status(400).json({ code: 'invalid_request', message: 'A model and a field are required' });
    }
    if (!req.bd.perms.is_admin) {
      return res.status(403).json({ code: 'not_authorized', message: 'Not authorized' });
    }
    // Same answer for a hidden field and for a field that does not exist
    if (fields.accessOf(modelConfig).levels[field] !== 'reveal') {
      return res.status(403).json({ code: 'not_revealable', message: 'This field cannot be revealed' });
    }

    const confirmation = await auth.confirmIdentity(req, { password: body.password, code: body.code });
    if (!confirmation.ok) {
      const status = confirmation.code === 'too_many_attempts' ? 429 : 403;
      return res.status(status).json({ code: confirmation.code, message: MESSAGES[confirmation.code] });
    }

    const items = await api.modelGetIn(modelSlug, [itemId], { whole: true });
    if (!items || !items.length) {
      return res.status(404).json({ code: 'not_found', message: 'Item not found' });
    }

    await audit.safeWrite({ type: 'reveal', model_slug: modelSlug, item_ids: [itemId], fields: [field], user_id: req.bd.user._id });

    res.json({ value: toJsonValue(_.get(items[0], field)) });
  };

  return {
    reveal
  };
};
