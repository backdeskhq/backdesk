// Own profile and license. The name and the logo of the app come from the `name` and `logo`
// options (served by the status and the bootstrap).
const license = require('../license');
const locales = require('../locales');
const { str, rawStr } = require('../utils');

module.exports = ({ store, state, auth }) => {
  const invalidThumbnail = res => {
    return res.status(400).json({
      code: 'invalid_thumbnail',
      message: 'The image must be a data:image/… URL or an https:// URL, 100 KB at most'
    });
  };

  // Account --------------------------------------------------------------------------

  const putAccount = async (req, res) => {
    const body = req.body || {};
    const patch = {};

    if (typeof body.firstname !== 'undefined') {
      patch.firstname = str(body.firstname, 100);
    }
    if (typeof body.lastname !== 'undefined') {
      patch.lastname = str(body.lastname, 100);
    }
    if (typeof body.thumbnail !== 'undefined') {
      const thumbnail = auth.checkThumbnail(body.thumbnail);
      if (!thumbnail.ok) {
        return invalidThumbnail(res);
      }
      patch.thumbnail = thumbnail.value;
    }

    // Language of the interface: a code of src/locales.js, or null to follow the `locale` option, then the browser
    if (typeof body.locale !== 'undefined') {
      if (body.locale !== null && !locales.isLocale(body.locale)) {
        return res.status(400).json({ code: 'invalid_locale', message: 'Unknown language' });
      }
      patch.locale = body.locale;
    }

    const user = Object.keys(patch).length ? await store.update('user', req.bd.user._id, patch) : req.bd.user;
    res.json({ user: auth.publicUser(user), locale: locales.isLocale(user.locale) ? user.locale : null });
  };

  // License --------------------------------------------------------------------------

  const getLicense = async (req, res) => {
    res.json(await state.getLicense());
  };

  const putLicense = async (req, res) => {
    const key = rawStr((req.body || {}).key, 5000).trim();
    const result = license.verify(key);
    if (!result.valid) {
      return res.status(400).json({
        code: 'invalid_license',
        reason: result.reason,
        message: 'This license key is not valid'
      });
    }
    res.json(await state.setLicenseKey(key));
  };

  const deleteLicense = async (req, res) => {
    res.json(await state.clearLicenseKey());
  };

  return {
    putAccount,
    getLicense,
    putLicense,
    deleteLicense
  };
};
