// Cached access to the few global settings stored in `_backdesk` (type `setting`):
// the generated secret, the license key and the learned public URL.
const crypto = require('crypto');
const license = require('./license');
const brand = require('./brand');

const CACHE_TTL = 10 * 1000;

module.exports = ({ conf, store }) => {
  const cache = new Map();

  const settingId = name => `setting_${name}`;

  const readSetting = async name => {
    const cached = cache.get(name);
    if (cached && Date.now() - cached.at < CACHE_TTL) {
      return cached.value;
    }
    const doc = await store.get('setting', settingId(name));
    cache.set(name, { at: Date.now(), value: doc });
    return doc;
  };

  const writeSetting = async (name, data) => {
    const id = settingId(name);
    let doc = await store.replace('setting', id, data, { ref: name });
    if (!doc) {
      try {
        doc = await store.insert('setting', data, { id, ref: name });
      }
      catch(e) {
        // Inserted by another process in the meantime
        doc = await store.replace('setting', id, data, { ref: name });
      }
    }
    cache.set(name, { at: Date.now(), value: doc });
    return doc;
  };

  const removeSetting = async name => {
    await store.remove('setting', settingId(name));
    cache.delete(name);
  };

  // Secret ---------------------------------------------------------------------------

  let secretPromise = null;

  const loadSecret = async () => {
    if (typeof conf.secret === 'string' && conf.secret.length >= 16) {
      return conf.secret;
    }
    const id = settingId('secret');
    const existing = await store.get('setting', id);
    if (existing && existing.value) {
      return existing.value;
    }
    const value = crypto.randomBytes(32).toString('hex');
    try {
      await store.insert('setting', { value }, { id, ref: 'secret' });
      return value;
    }
    catch(e) {
      // Two processes booting at the same time: the fixed id makes the second insert fail
      const again = await store.get('setting', id);
      if (again && again.value) {
        return again.value;
      }
      throw e;
    }
  };

  const getSecret = () => {
    if (!secretPromise) {
      secretPromise = loadSecret().catch(e => {
        secretPromise = null;
        throw e;
      });
    }
    return secretPromise;
  };

  // App ------------------------------------------------------------------------------

  // The name and the logo come from the `name` and `logo` options
  const getApp = async () => ({
    name: conf.name,
    thumbnail: conf.logo
  });

  // License --------------------------------------------------------------------------

  const getLicense = async () => {
    const doc = await readSetting('license');
    const storedKey = doc && typeof doc.key === 'string' ? doc.key : null;
    // The key pasted in the UI comes first, then the `license` option / environment variable
    return license.pick([storedKey, conf.license]);
  };

  const setLicenseKey = async key => {
    await writeSetting('license', { key });
    return getLicense();
  };

  const clearLicenseKey = async () => {
    await removeSetting('license');
    return getLicense();
  };

  // Public URL -----------------------------------------------------------------------

  // The URL of the mount point as seen during an authenticated admin request. It is the
  // only origin we trust for links emailed from unauthenticated requests (password
  // reset), where the Host header is attacker controlled.
  const getLearnedPublicUrl = async () => {
    const doc = await readSetting('public_url');
    return doc && typeof doc.value === 'string' ? doc.value : null;
  };

  const learnPublicUrl = async url => {
    if (conf.publicUrl || !url) {
      return;
    }
    const current = await getLearnedPublicUrl();
    if (current !== url) {
      await writeSetting('public_url', { value: url });
    }
  };

  return {
    getSecret,
    getApp,
    getLicense,
    setLicenseKey,
    clearLicenseKey,
    getLearnedPublicUrl,
    learnPublicUrl,
    brand
  };
};
