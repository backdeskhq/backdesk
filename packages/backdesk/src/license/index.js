// Offline license verification (Ed25519). No network call, ever.
//
// Key = BD1.<base64url(JSON payload)>.<base64url(Ed25519 signature of the payload bytes)>
// Payload = { id, email, plan: 'pro', projects: 1 | 'unlimited', issued_at }
//
// A key never expires: it is valid for every version of the package, forever.
const crypto = require('crypto');
const brand = require('../brand');

const PUBLIC_KEY_PEM = [
  '-----BEGIN PUBLIC KEY-----',
  'MCowBQYDK2VwAyEA/tFWF9DG+50/XmlhMlRynt72WzI5hEIItHbMfBrCDlQ=',
  '-----END PUBLIC KEY-----'
].join('\n');

// What a Pro key unlocks. The number of users is never limited.
const FEATURES = ['roles', 'agents', 'ip_restriction', 'sso'];
const MAX_KEY_LENGTH = 4096;

let publicKey = null;
const getPublicKey = () => {
  if (!publicKey) {
    publicKey = crypto.createPublicKey(PUBLIC_KEY_PEM);
  }
  return publicKey;
};

const invalid = reason => ({ valid: false, reason, payload: null });

// -> { valid, reason?, payload }
// reason: 'malformed' | 'bad_signature' | 'invalid_payload'
const verify = key => {
  if (typeof key !== 'string' || !key.trim() || key.length > MAX_KEY_LENGTH) {
    return invalid('malformed');
  }

  const parts = key.trim().split('.');
  if (parts.length !== 3 || parts[0] !== brand.licensePrefix || !parts[1] || !parts[2]) {
    return invalid('malformed');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(parts[1]) || !/^[A-Za-z0-9_-]+$/.test(parts[2])) {
    return invalid('malformed');
  }

  const payloadBytes = Buffer.from(parts[1], 'base64url');
  const signature = Buffer.from(parts[2], 'base64url');

  let signed = false;
  try {
    signed = crypto.verify(null, payloadBytes, getPublicKey(), signature);
  }
  catch(e) {
    signed = false;
  }
  if (!signed) {
    return invalid('bad_signature');
  }

  let payload = null;
  try {
    payload = JSON.parse(payloadBytes.toString('utf8'));
  }
  catch(e) {
    return invalid('invalid_payload');
  }

  const validPayload = payload &&
    typeof payload === 'object' &&
    payload.plan === 'pro' &&
    typeof payload.email === 'string' &&
    (payload.projects === 'unlimited' || (Number.isInteger(payload.projects) && payload.projects > 0));

  if (!validPayload) {
    return invalid('invalid_payload');
  }

  return { valid: true, payload };
};

const freeLicense = () => ({
  plan: 'free',
  valid: false,
  features: { roles: false, agents: false, ip_restriction: false, sso: false }
});

// The object exposed by the API (bootstrap + /api/app/license)
const describe = key => {
  if (!key) {
    return freeLicense();
  }

  const result = verify(key);
  if (!result.valid) {
    const license = { ...freeLicense(), reason: result.reason };
    if (result.payload) {
      license.email = result.payload.email;
      license.projects = result.payload.projects;
    }
    return license;
  }

  return {
    plan: 'pro',
    valid: true,
    email: result.payload.email,
    projects: result.payload.projects,
    features: { roles: true, agents: true, ip_restriction: true, sso: true }
  };
};

// Several candidate keys (pasted in the UI, option, environment): the first valid one wins
const pick = keys => {
  const candidates = keys.filter(key => typeof key === 'string' && key.trim());
  const valid = candidates.find(key => verify(key).valid);
  return describe(valid || candidates[0] || null);
};

const hasFeature = (license, feature) => {
  return !!(license && license.features && license.features[feature] === true);
};

const GATE_MESSAGES = {
  roles: `Custom roles need a ${brand.name} Pro license`,
  sso: `Single sign-on needs a ${brand.name} Pro license`,
  ip_restriction: `The IP restriction ("authorizedIps" option) needs a ${brand.name} Pro license: set it with the "license" option or ${brand.licenseEnv}, or remove "authorizedIps"`
};

const gateBody = feature => ({
  code: 'license_required',
  feature,
  message: GATE_MESSAGES[feature] || `This feature requires a ${brand.name} Pro license`
});

module.exports = {
  PUBLIC_KEY_PEM,
  FEATURES,
  verify,
  describe,
  pick,
  hasFeature,
  gateBody,
  freeLicense
};
