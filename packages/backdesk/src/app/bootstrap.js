// GET /api/app/bootstrap: everything the UI needs to start, in one call.
// Replaces the legacy trio `GET /api/current_user` + `GET /api/projects/:id` +
// `POST /api/projects/:id/ui_config` and the core's `GET /config`.
const license = require('../license');
const locales = require('../locales');
const dataPerm = require('../data/perm');
const { effectiveSettings } = require('./declared');

module.exports = ({ conf, state, api, auth }) => {
  // What the connector knows about a model (ex core `GET /config`)
  const describeModel = modelConfig => {
    const primaryKeys = api.getModelPrimaryKeys(modelConfig.model);
    return {
      slug: modelConfig.slug,
      realname: api.getModelRealname(modelConfig.model),
      properties: api.getModelProperties(modelConfig.model),
      relationships: (api.getModelRelationships(modelConfig.model) || []).map(relationship => ({
        model_slug: relationship.model_slug,
        slug: relationship.slug,
        ref_field: relationship.ref_field
      })),
      idField: primaryKeys.length > 1 ? 'amCompositeId' : primaryKeys[0],
      primaryKeys,
      actions: (modelConfig.actions || []).map(action => ({
        label: action.label,
        code: action.code,
        approval: action.approval === 'none' ? 'none' : 'required'
      })),
      segments: (modelConfig.segments || []).map(segment => ({ label: segment.label, code: segment.code }))
    };
  };

  const buildModels = perms => {
    const models = [];
    conf.models
      .filter(modelConfig => !!modelConfig.model)
      .forEach(modelConfig => {
        const authorized = perms.canAccessModel(modelConfig.slug);
        // A model that is only referenced by an authorized model is still described
        // (labels of the references), with no permission at all.
        const referenceOnly = !authorized && dataPerm.isReferencedByAuthorizedModel(conf, api, perms, modelConfig.slug);
        if (!authorized && !referenceOnly) {
          return;
        }

        const model = describeModel(modelConfig);
        // What the `modelSettings` option declares; the rest is guessed from the fields of the model
        const modelSettings = effectiveSettings(conf, api, modelConfig);
        const declared = conf.modelSettings.get(modelConfig.slug);

        // Actions config: merge the actions of the code with their UI settings
        if (model.actions.length > 0 && Array.isArray(modelSettings.actions) && modelSettings.actions.length > 0) {
          model.actions = model.actions.map(action => {
            const matchAction = modelSettings.actions.find(a => a.code === action.code);
            return matchAction ? { ...action, ...matchAction, code: action.code, approval: action.approval } : action;
          });
        }

        const ui = perms.modelPerm(modelConfig.slug);

        model.segments = model.segments.filter(segment => {
          return ui.can_use_segments.includes('*') || ui.can_use_segments.includes(segment.code);
        });
        model.relationships = model.relationships.filter(relationship => perms.canAccessModel(relationship.model_slug));

        if (referenceOnly) {
          model.actions = [];
          model.segments = [];
          model.relationships = [];
        }

        models.push({
          ...modelSettings,
          ...model,
          have_overview: !!declared && declared.overview.length > 0,
          reference_only: referenceOnly,
          perm_ui: ui
        });
      });

    return models;
  };

  const getBootstrap = async (req, res) => {
    const { user, perms } = req.bd;
    const app = await state.getApp();
    const currentLicense = await state.getLicense();
    const appConfig = api.getAppConfig();
    const agentsEnabled = license.hasFeature(currentLicense, 'agents');

    if (perms.is_admin) {
      await auth.learnPublicUrl(req);
    }

    res.json({
      user: auth.publicUser(user),
      app: {
        name: app.name,
        thumbnail: app.thumbnail,
        database: conf.database,
        package: { name: appConfig.package, version: appConfig.version }
      },
      role: perms.role,
      role_name: perms.role_name,
      // Language of the interface: the one the user chose in their account, and the one of the
      // `locale` option. Both can be null: the UI then follows the browser.
      locale: { user: locales.isLocale(user.locale) ? user.locale : null, default: conf.locale },
      // How this user confirms who they are before a masked value is revealed (`access: 'reveal'`):
      // 'password', 'code', or null when they cannot (not an admin, or nothing to ask them)
      confirm_with: perms.is_admin ? auth.confirmationMethod(user) : null,
      perm_ui: perms.ui,
      models: buildModels(perms),
      features: {
        agents: agentsEnabled,
        mcp: agentsEnabled,
        agent_store: true
      },
      license: currentLicense
    });
  };

  return {
    getBootstrap,
    describeModel,
    buildModels
  };
};
