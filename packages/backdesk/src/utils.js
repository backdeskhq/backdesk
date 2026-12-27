const crypto = require('crypto');

const randomId = () => crypto.randomBytes(16).toString('hex');

const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

const sha256 = value => crypto.createHash('sha256').update(String(value)).digest('hex');

const hmac = (secret, value) => crypto.createHmac('sha256', String(secret)).update(String(value)).digest('hex');

// Constant-time comparison of two strings (hashed first so the lengths never leak)
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// Cast any user input to a trimmed string (objects and arrays become '') so that
// a JSON body can never smuggle a query operator such as { "$ne": "" }.
const str = (value, max = 1000) => {
  if (typeof value === 'string') {
    return value.trim().slice(0, max);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
};

// Same as str() but without trimming (passwords)
const rawStr = (value, max = 1000) => {
  if (typeof value !== 'string') {
    return '';
  }
  return value.slice(0, max);
};

const isPlainObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

const strArray = (value, maxItems = 500, maxLength = 200) => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter(item => typeof item === 'string' || typeof item === 'number')
    .map(item => String(item).slice(0, maxLength))
    .slice(0, maxItems);
};

const isEmail = value => typeof value === 'string' && value.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const slugify = value => {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
};

// A picture given as `data:image/...;base64,...` or as an https URL, `maxLength` characters at most
const isImageSource = (value, maxLength = 100 * 1024) => {
  if (typeof value !== 'string' || value.length > maxLength) {
    return false;
  }
  return /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/i.test(value) || /^https:\/\/[^\s<>"']+$/i.test(value);
};

// Express 4 does not catch rejected promises: wrap every async handler
const asyncHandler = fn => (req, res, next) => {
  Promise.resolve()
    .then(() => fn(req, res, next))
    .catch(next);
};

const nowIso = () => new Date().toISOString();

module.exports = {
  randomId,
  randomToken,
  sha256,
  hmac,
  safeEqual,
  str,
  rawStr,
  strArray,
  isPlainObject,
  isEmail,
  isImageSource,
  slugify,
  asyncHandler,
  nowIso
};
