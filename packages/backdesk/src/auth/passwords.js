// Password hashing with Node's scrypt (no native dependency).
// Stored as `scrypt$N$r$p$salt$hash` (salt and hash in base64).
const crypto = require('crypto');

const N = 32768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
// scrypt needs 128 * N * r bytes
const maxmem = (n, r) => 128 * n * r * 2;

const MIN_LENGTH = 8;
const MAX_LENGTH = 200;

const derive = (password, salt, n, r, p, length) => {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, length, { N: n, r, p, maxmem: maxmem(n, r) }, (err, key) => {
      if (err) {
        return reject(err);
      }
      resolve(key);
    });
  });
};

const hash = async password => {
  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = await derive(password, salt, N, R, P, KEY_LENGTH);
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
};

const verify = async (password, stored) => {
  if (typeof password !== 'string' || typeof stored !== 'string') {
    return false;
  }
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const n = parseInt(parts[1], 10);
  const r = parseInt(parts[2], 10);
  const p = parseInt(parts[3], 10);
  // Refuse absurd parameters (a corrupted row must not become a denial of service)
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p) || n < 2 || n > 1048576 || r < 1 || r > 32 || p < 1 || p > 16) {
    return false;
  }
  try {
    const salt = Buffer.from(parts[4], 'base64');
    const expected = Buffer.from(parts[5], 'base64');
    const key = await derive(password, salt, n, r, p, expected.length);
    return key.length === expected.length && crypto.timingSafeEqual(key, expected);
  }
  catch(e) {
    return false;
  }
};

// Verified when the account does not exist, so that the response time does not tell
// whether an email is registered.
let dummyPromise = null;
const verifyDummy = async password => {
  if (!dummyPromise) {
    dummyPromise = hash(crypto.randomBytes(16).toString('hex'));
  }
  await verify(password, await dummyPromise);
  return false;
};

const isValid = password => {
  return typeof password === 'string' && password.length >= MIN_LENGTH && password.length <= MAX_LENGTH;
};

module.exports = {
  hash,
  verify,
  verifyDummy,
  isValid,
  MIN_LENGTH,
  MAX_LENGTH
};
