// Permissions, computed on the server from the session on every request.
//
// admin  : everything
// member : data + dashboards + collaboration, no settings
// a role of the `roles` option (src/auth/config.js): what the role says
const SECTIONS = ['data', 'dashboard', 'collaboration', 'settings'];
const MEMBER_SECTIONS = ['data', 'dashboard', 'collaboration'];
const ROLES = ['admin', 'member'];

const isAdminRole = role => role === 'admin';

const toArray = value => (Array.isArray(value) ? value : []);

const NO_ACCESS = {
  can_create: false,
  can_update: [],
  can_delete: false,
 
  can_use_actions: [],
  can_use_segments: []
};

// `role` = 'admin' | 'member', `customRole` = a normalized role of the `roles` option (or
// null), `missingRole` = the user has a role that is not declared (no access at all, fail closed)
const compute = ({ role: givenRole, customRole = null, missingRole = false, models = [] }) => {
  const role = ROLES.includes(givenRole) ? givenRole : 'member';
  const admin = isAdminRole(role);
  const restricted = !admin && (!!customRole || missingRole);

  let authorizedSections;
  let authorizedModels;

  if (admin) {
    authorizedSections = SECTIONS.slice();
    authorizedModels = ['*'];
  }
  else if (restricted) {
    authorizedSections = customRole
      ? toArray(customRole.authorized_sections).filter(section => MEMBER_SECTIONS.includes(section))
      : [];
    authorizedModels = customRole ? toArray(customRole.authorized_models).map(String) : [];
  }
  else {
    authorizedSections = MEMBER_SECTIONS.slice();
    authorizedModels = ['*'];
  }

  const canAccessModel = slug => {
    return typeof slug === 'string' && !!slug && (authorizedModels.includes('*') || authorizedModels.includes(slug));
  };

  const hasSection = section => authorizedSections.includes(section);

  // Per-model permissions, with the developer's options (canCreate...) on top
  const modelPerm = slug => {
    let perm = { ...NO_ACCESS };

    if (canAccessModel(slug)) {
      if (admin) {
        perm = { can_create: true, can_update: ['*'], can_delete: true, can_use_actions: ['*'], can_use_segments: ['*'] };
      }
      else if (!restricted) {
        perm = { can_create: true, can_update: ['*'], can_delete: true, can_use_actions: ['*'], can_use_segments: ['*'] };
      }
      else if (customRole) {
        const match = toArray(customRole.formatted_data).find(item => item && item.model === slug);
        if (match) {
          perm = {
            can_create: match.can_create === true,
            can_update: toArray(match.can_update).map(String),
            can_delete: match.can_delete === true,
            can_use_actions: toArray(match.can_use_actions).map(String),
            can_use_segments: toArray(match.can_use_segments).map(String)
          };
        }
      }
    }

    const modelConfig = models.find(m => m.slug === slug);
    const options = (modelConfig && modelConfig.options) || {};
    if (options.canCreate === false) {
      perm.can_create = false;
    }
    if (options.canUpdate === false) {
      perm.can_update = [];
    }
    if (options.canDelete === false) {
      perm.can_delete = false;
    }

    return perm;
  };

  // Dashboards: a custom role sees them all unless it hides some, per slug. Nobody edits them:
  // they are declared in the code.
  const canAccessDashboard = slug => {
    if (!hasSection('dashboard')) {
      return false;
    }
    if (!restricted) {
      return true;
    }
    if (!customRole) {
      return false;
    }
    const levels = customRole.dashboards || {};
    const level = typeof slug === 'string' && Object.prototype.hasOwnProperty.call(levels, slug)
      ? levels[slug]
      : customRole.dashboard_default || 'read';
    return level !== 'none';
  };

  return {
    role,
    role_name: customRole && !admin ? customRole.name || null : null,
    is_admin: admin,
    is_restricted: restricted,
    authorized_sections: authorizedSections,
    authorized_models: authorizedModels,
    ui: {
      visible_sections: authorizedSections.slice(),
      visible_models: authorizedModels.slice(),
      visible_settings_sections: admin ? ['*'] : []
    },
    canAccessModel,
    hasSection,
    modelPerm,
    canAccessDashboard
  };
};

module.exports = {
  compute,
  isAdminRole,
  SECTIONS,
  MEMBER_SECTIONS,
  ROLES
};
