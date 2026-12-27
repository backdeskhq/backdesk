// The `users`, `roles` and `auth` options: who may sign in and what they may do.
// Nothing here is stored: the configuration is the source of truth in every environment.
//
//   users: [{ email, role, password?, emailCode?, firstname?, lastname? }]
//   roles: { <key>: { name?, sections?, models: { <slug> | '*': level }, dashboards?: { <slug> | '*': boolean } } }
//   auth:  async req => ({ email, role, firstname?, lastname? }) | null
const brand = require('../brand');
const sso = require('./sso');
const { sha256, str, strArray, isPlainObject, isEmail } = require('../utils');

const BUILT_IN_ROLES = ['admin', 'member'];
const MEMBER_SECTIONS = ['data', 'dashboard', 'collaboration'];
const ROLE_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/;
const MIN_PASSWORD_LENGTH = 8;

const fail = message => {
  throw new Error(`${brand.name}: ${message}`);
};

const warn = message => console.warn(`${brand.logPrefix} ${message}`);

// Roles --------------------------------------------------------------------------------

// true -> everything, false / undefined -> nothing, array -> the listed ones
const listOrAll = value => {
  if (value === true) {
    return ['*'];
  }
  if (Array.isArray(value)) {
    return strArray(value);
  }
  return [];
};

const NO_MODEL_ACCESS = null;

// 'read' | 'write' | true | false | { create, update, delete, actions, segments }
// -> the permissions of one model, or null when the model is closed
const modelLevel = (value, where) => {
  if (value === false || value === null || typeof value === 'undefined') {
    return NO_MODEL_ACCESS;
  }
  if (value === 'read') {
    return { can_create: false, can_update: [], can_delete: false, can_use_actions: [], can_use_segments: ['*'] };
  }
  if (value === 'write' || value === true) {
    return { can_create: true, can_update: ['*'], can_delete: true, can_use_actions: ['*'], can_use_segments: ['*'] };
  }
  if (isPlainObject(value)) {
    return {
      can_create: value.create === true,
      can_update: listOrAll(value.update),
      can_delete: value.delete === true,
     
      can_use_actions: listOrAll(value.actions),
      // Segments are saved filters: open unless closed or listed
      can_use_segments: typeof value.segments === 'undefined' ? ['*'] : listOrAll(value.segments)
    };
  }
  return fail(`${where} must be "read", "write", true, false or an object { create, update, delete, actions, segments }`);
};

const dashboardLevel = (value, where) => {
  if (value === false || value === 'none') {
    return 'none';
  }
  if (value === true || value === 'read') {
    return 'read';
  }
  return fail(`${where} must be true or false`);
};

// -> Map key -> { _id, key, name, authorized_sections, authorized_models, formatted_data,
//                 dashboard_default, dashboards }
const normalizeRoles = (input, models) => {
  const roles = new Map();
  if (typeof input === 'undefined' || input === null) {
    return roles;
  }
  if (!isPlainObject(input)) {
    fail('the "roles" option must be an object { <key>: { models } }');
  }
  const slugs = models.map(model => model.slug);

  Object.keys(input).forEach(key => {
    const role = input[key];
    if (!ROLE_KEY_PATTERN.test(key)) {
      fail(`invalid role key "${key}" (letters, digits, "_" and "-" only)`);
    }
    if (BUILT_IN_ROLES.includes(key) || key === 'owner') {
      fail(`"${key}" is a reserved role name`);
    }
    if (!isPlainObject(role)) {
      fail(`roles.${key} must be an object`);
    }

    let sections = MEMBER_SECTIONS.slice();
    if (typeof role.sections !== 'undefined') {
      if (!Array.isArray(role.sections)) {
        fail(`roles.${key}.sections must be an array`);
      }
      role.sections.forEach(section => {
        if (!MEMBER_SECTIONS.includes(section)) {
          fail(`roles.${key}.sections: unknown section "${section}" (${MEMBER_SECTIONS.join(', ')})`);
        }
      });
      sections = MEMBER_SECTIONS.filter(section => role.sections.includes(section));
    }

    const modelsInput = typeof role.models === 'undefined' ? {} : role.models;
    if (!isPlainObject(modelsInput)) {
      fail(`roles.${key}.models must be an object { <model slug>: "read" | "write" | { ... } }`);
    }
    Object.keys(modelsInput).forEach(slug => {
      if (slug !== '*' && !slugs.includes(slug)) {
        warn(`roles.${key}.models: unknown model "${slug}", ignored`);
      }
    });
    const formattedData = [];
    slugs.forEach(slug => {
      const hasOwn = Object.prototype.hasOwnProperty.call(modelsInput, slug);
      const level = modelLevel(hasOwn ? modelsInput[slug] : modelsInput['*'], `roles.${key}.models.${hasOwn ? slug : '*'}`);
      if (level) {
        formattedData.push({ model: slug, ...level });
      }
    });

    const dashboardsInput = typeof role.dashboards === 'undefined' ? {} : role.dashboards;
    if (!isPlainObject(dashboardsInput)) {
      fail(`roles.${key}.dashboards must be an object { <dashboard slug> | "*": true | false }`);
    }
    const dashboards = {};
    let dashboardDefault = 'read';
    Object.keys(dashboardsInput).forEach(slug => {
      const level = dashboardLevel(dashboardsInput[slug], `roles.${key}.dashboards.${slug}`);
      if (slug === '*') {
        dashboardDefault = level;
      }
      else {
        dashboards[slug] = level;
      }
    });

    roles.set(key, {
      _id: key,
      key,
      name: str(role.name, 80) || key,
      authorized_sections: sections,
      authorized_models: formattedData.map(item => item.model),
      formatted_data: formattedData,
      dashboard_default: dashboardDefault,
      dashboards
    });
  });

  return roles;
};

const isKnownRole = (role, roles) => typeof role === 'string' && (BUILT_IN_ROLES.includes(role) || roles.has(role));

const describeRoles = roles => BUILT_IN_ROLES.concat(Array.from(roles.keys())).map(role => `"${role}"`).join(', ');

// Users --------------------------------------------------------------------------------

const normalizeEmail = email => str(email, 190).toLowerCase();

// Same id in every environment: what the feed, the dashboards and the audit trail point to
const userIdOf = email => sha256(`user:${normalizeEmail(email)}`).slice(0, 32);

const isPasswordHash = value => /^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/.test(value);

// -> [{ email, role, password: { type: 'plain' | 'hash', value } | null, emailCode, firstname, lastname }]
const normalizeUsers = (input, roles, { hasMailer, hasSso }) => {
  if (!Array.isArray(input)) {
    fail('the "users" option must be an array of { email, role, password?, emailCode? }');
  }
  const users = input.map((entry, index) => {
    if (!isPlainObject(entry)) {
      fail(`users[${index}] must be an object { email, role, password?, emailCode? }`);
    }
    const email = normalizeEmail(entry.email);
    if (!isEmail(email)) {
      fail(`users[${index}].email is not a valid email`);
    }
    if (!isKnownRole(entry.role, roles)) {
      fail(`users[${index}].role (${email}) must be one of ${describeRoles(roles)}`);
    }

    let password = null;
    if (typeof entry.password === 'string' && entry.password) {
      password = { type: isPasswordHash(entry.password) ? 'hash' : 'plain', value: entry.password };
      if (password.type === 'plain' && entry.password.length < MIN_PASSWORD_LENGTH) {
        warn(`users[${index}] (${email}): the password is shorter than ${MIN_PASSWORD_LENGTH} characters`);
      }
    }
    const emailCode = entry.emailCode === true;

    // Never fatal: a missing environment variable must not take the host app down
    if (emailCode && !hasMailer) {
      warn(`users[${index}] (${email}): "emailCode" needs the "mailer" option, codes cannot be sent`);
    }
    // With single sign-on, a user needs nothing else
    if (!password && !(emailCode && hasMailer) && !hasSso) {
      warn(`users[${index}] (${email}) has no password${emailCode ? '' : ' and no "emailCode"'}: this user cannot sign in`);
    }

    return {
      email,
      role: entry.role,
      password,
      emailCode,
      firstname: typeof entry.firstname === 'string' ? str(entry.firstname, 100) : null,
      lastname: typeof entry.lastname === 'string' ? str(entry.lastname, 100) : null
    };
  });

  users.forEach((user, index) => {
    if (users.findIndex(other => other.email === user.email) !== index) {
      fail(`two users share the email "${user.email}"`);
    }
  });

  return users;
};

// -> { mode: 'static' | 'custom' | null, users, roles, auth }
const normalize = (options, models) => {
  const hasUsers = typeof options.users !== 'undefined' && options.users !== null;
  const hasAuth = typeof options.auth !== 'undefined' && options.auth !== null;

  if (hasUsers && hasAuth) {
    fail('use either the "users" option (static users) or the "auth" option (your own login), not both');
  }
  if (hasAuth && typeof options.auth !== 'function') {
    fail('the "auth" option must be a function: async req => ({ email, role }) or null');
  }

  const hasSsoOption = typeof options.sso !== 'undefined' && options.sso !== null;
  if (hasSsoOption && hasAuth) {
    fail('the "sso" option works with "users": with "auth", signing in is the business of your own login');
  }

  const roles = normalizeRoles(options.roles, models);
  // Single sign-on providers (Pro): they prove who the visitor is, `users` says what they may do
  const providers = hasSsoOption ? sso.normalize(options.sso, warn) : [];
  const users = hasUsers
    ? normalizeUsers(options.users, roles, { hasMailer: typeof options.mailer === 'function', hasSso: providers.length > 0 })
    : [];

  let mode = null;
  if (hasAuth) {
    mode = 'custom';
  }
  else if (users.length) {
    mode = 'static';
  }

  return {
    mode,
    users,
    roles,
    sso: providers,
    auth: hasAuth ? options.auth : null
  };
};

module.exports = {
  normalize,
  normalizeEmail,
  userIdOf,
  isKnownRole,
  describeRoles,
  BUILT_IN_ROLES,
  MEMBER_SECTIONS
};
