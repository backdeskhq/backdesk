// Permissions of the data API. The legacy read them from JWT tokens minted by the SaaS
// (AM-Admin-Perm-Token, AM-Admin-Model-Perm-Token); here they are computed on the
// server from the session (`req.bd.perms`) on every request.
const notAuthorized = res => res.status(403).json({ code: 'not_authorized', message: 'Not authorized' });

const isAllowed = (list, code) => Array.isArray(list) && (list.includes('*') || list.includes(code));

// Same shape as the payload of the legacy tokens, so the ported controllers are unchanged
const attach = (req, res, next) => {
  const perms = req.bd.perms;
  req.permData = {
    role: perms.role,
    authorized_sections: perms.authorized_sections,
    authorized_models: perms.authorized_models
  };
  if (typeof req.params.model === 'string') {
    req.modelPermData = { ...perms.modelPerm(req.params.model), model: req.params.model };
  }
  next();
};

const canAccessModel = (req, res, next) => {
  if (req.bd.perms.canAccessModel(req.params.model)) {
    return next();
  }
  notAuthorized(res);
};

const canCreate = (req, res, next) => {
  if (req.modelPermData && req.modelPermData.can_create === true) {
    return next();
  }
  notAuthorized(res);
};

const canUpdate = (req, res, next) => {
  const data = req.body && req.body.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(403).json({ message: 'Invalid request' });
  }

  const allowed = req.modelPermData && Array.isArray(req.modelPermData.can_update) ? req.modelPermData.can_update : [];
  const keys = Object.keys(data);

  // `a.b` is covered by a permission on `a`
  const isKeyAllowed = key => allowed.includes(key) || allowed.includes(key.split('.')[0]);

  if (allowed.length && (allowed.includes('*') || keys.every(isKeyAllowed))) {
    return next();
  }
  notAuthorized(res);
};

const canDelete = (req, res, next) => {
  if (req.modelPermData && req.modelPermData.can_delete === true) {
    return next();
  }
  notAuthorized(res);
};

const canExecuteCA = (req, res, next) => {
  const caCode = req.params.ca;
  if (caCode && req.modelPermData && isAllowed(req.modelPermData.can_use_actions, caCode)) {
    return next();
  }
  notAuthorized(res);
};

// GET /models/:model?segment={"type":"code","data":"..."} (after parseQuery)
const canUseSegment = (req, res, next) => {
  const segment = req.query && req.query.segment;
  if (!segment || !segment.data) {
    return next();
  }
  if (req.modelPermData && isAllowed(req.modelPermData.can_use_segments, segment.data)) {
    return next();
  }
  notAuthorized(res);
};

// For /refs and /autocomplete: allow an authorized model, or a model referenced (ref / refPath)
// by an authorized model, so that reference labels keep resolving for restricted roles.
const isReferencedByAuthorizedModel = (_conf, api, perms, modelSlug) => {
  const target = _conf.models.find(m => m.slug === modelSlug && !!m.model);
  if (!target) {
    return false;
  }

  const targetRealname = api.getModelRealname(target.model);
  const authorizedModels = _conf.models.filter(m => !!m.model && perms.canAccessModel(m.slug));

  return authorizedModels.some(m => {
    let properties = [];
    try {
      properties = api.getModelProperties(m.model) || [];
    }
    catch(e) {
      properties = [];
    }
    return properties.some(property => {
      if (property.ref && property.ref === targetRealname) {
        return true;
      }
      if (property.refPath) {
        const refPathProperty = properties.find(p => p.path === property.refPath);
        return !!(refPathProperty && Array.isArray(refPathProperty.enum) && refPathProperty.enum.includes(targetRealname));
      }
      return false;
    });
  });
};

const canAccessModelOrReferenced = (_conf, api) => (req, res, next) => {
  const modelSlug = req.params.model;

  if (req.bd.perms.canAccessModel(modelSlug)) {
    return next();
  }

  if (typeof modelSlug === 'string' && isReferencedByAuthorizedModel(_conf, api, req.bd.perms, modelSlug)) {
    return next();
  }

  notAuthorized(res);
};

module.exports = {
  attach,
  isAllowed,
  canAccessModel,
  canCreate,
  canUpdate,
  canDelete,
  canExecuteCA,
  canUseSegment,
  canAccessModelOrReferenced,
  isReferencedByAuthorizedModel,
  notAuthorized
};
