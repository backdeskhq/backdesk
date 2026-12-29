// How the models and the dashboards look. Everything comes from the code of the host app and
// nothing is stored: like the users and the roles, it is the same in every environment.
//   - zero-config: what is guessed for a model nobody described
//   - the `modelSettings` option: names, columns, field formats, overview of the models
//   - the `dashboards` option
// There is no editor in the UI: the configuration is the only place to change them.
const blocks = require('./blocks');
const { str, strArray, isPlainObject, slugify } = require('../utils');
const fieldRules = require('../fields');

const stableId = blocks.stableId;

const MAX_ITEMS = 500;
const MAX_DASHBOARDS = 50;
const SETTINGS_KEYS = ['singular_name', 'plural_name', 'reference_fields', 'list_view_fields', 'item_view_fields'];
// image, currency, bytes: how a value is shown. tags: a list of texts, shown as labels and edited as such
// (an array, or a JSON column that holds one). text: a long text, edited in a box of several lines.
const DISPLAY_TYPES = ['default', 'image', 'currency', 'bytes', 'tags', 'text'];

// Zero-config --------------------------------------------------------------------------

// Fields that name an item, best first (compared in lowercase, without "_")
const REFERENCE_CANDIDATES = [
  'name', 'title', 'label', 'fullname', 'displayname', 'username', 'subject',
  'email', 'number', 'reference', 'code', 'slug'
];
const FIRSTNAME_CANDIDATES = ['firstname', 'givenname'];
const LASTNAME_CANDIDATES = ['lastname', 'familyname', 'surname'];
// Never picked as the name of an item
const UNFIT_REFERENCE_PATTERN = /(avatar|logo|image|picture|photo|thumbnail|icon|url|link|html|body|content|description|notes?|comment|value)$/;
// Shown as a block of JSON: too wide for a column
const WIDE_TYPES = ['JSON', 'Mixed', 'Object', 'Map', 'Embedded', 'ArrayOfObject', 'Array'];

const normalizeName = path => String(path).toLowerCase().replace(/_/g, '');

const isPlainString = property => {
  return property.type === 'String' && !property.enum && !property.ref && !property.refPath;
};

// The field(s) that best name an item of the model: [] when nothing fits (the id is shown)
const guessReferenceFields = (properties, primaryKeys = []) => {
  const candidates = (properties || []).filter(property => {
    return isPlainString(property) &&
      !['masked', 'reveal'].includes(property.access) &&
      !property.path.includes('.') &&
      !primaryKeys.includes(property.path) &&
      !fieldRules.hasSensitiveName(property.path);
  });
  const byName = names => candidates.find(property => names.includes(normalizeName(property.path)));

  const firstname = byName(FIRSTNAME_CANDIDATES);
  const lastname = byName(LASTNAME_CANDIDATES);
  if (firstname && lastname) {
    return [firstname.path, lastname.path];
  }
  for (const name of REFERENCE_CANDIDATES) {
    const match = byName([name]);
    if (match) {
      return [match.path];
    }
  }
  if (firstname || lastname) {
    return [(firstname || lastname).path];
  }
  // Else the first plain text field
  const first = candidates.find(property => !UNFIT_REFERENCE_PATTERN.test(normalizeName(property.path)));
  return first ? [first.path] : [];
};

// Columns of the list: the first level fields, without the masked values and the JSON blocks
const guessListViewFields = properties => {
  const firstLevel = (properties || []).filter(property => !property.path.includes('.'));
  const kept = firstLevel.filter(property => {
    return !['masked', 'reveal'].includes(property.access) && !WIDE_TYPES.includes(property.type);
  });
  // Nothing hidden: an empty list means "every field" for the UI
  if (kept.length === firstLevel.length || kept.length === 0) {
    return [];
  }
  return kept.map(property => ({ type: 'field', name: property.path }));
};

const describe = (api, modelConfig) => {
  let properties = [];
  let primaryKeys = [];
  try {
    properties = api.getModelProperties(modelConfig.model) || [];
    primaryKeys = api.getModelPrimaryKeys(modelConfig.model) || [];
  }
  catch(e) {
    properties = [];
  }
  return { properties, primaryKeys };
};

// Settings of a model nobody configured (same shape as a `model_settings` document)
const zeroConfigSettings = (api, modelConfig) => {
  const { properties, primaryKeys } = describe(api, modelConfig);
  return {
    slug: modelConfig.slug,
    singular_name: modelConfig.slug,
    plural_name: modelConfig.slug,
    reference_fields: guessReferenceFields(properties, primaryKeys),
    list_view_fields: guessListViewFields(properties),
    item_view_fields: [],
    fields: [],
    actions: []
  };
};

// The settings of a model as the UI and the data API use them: what the `modelSettings` option
// declares, on top of the zero-config ones
const effectiveSettings = (conf, api, modelConfig) => {
  const zeroConfig = zeroConfigSettings(api, modelConfig);
  const declared = conf.modelSettings.get(modelConfig.slug);
  if (!declared) {
    return zeroConfig;
  }
  const settings = { ...zeroConfig, fields: declared.settings.fields, actions: declared.settings.actions };
  declared.keys.forEach(key => {
    settings[key] = declared.settings[key];
  });
  return settings;
};

// Access to the fields ------------------------------------------------------------------

// Decides the access level of every field (src/fields.js) and keeps it on the model configuration
// (`modelConfig.fieldAccess`), where the connectors read it. To be called before anything else
// describes the models: from then on a hidden field is not described any more.
//
// The level of a field is, in this order:
//   1. the one of `modelSettings.<slug>.fields: [{ name, access }]`
//   2. `hidden` when the model keeps the field out of its own queries (Mongoose `select: false`,
//      `attributes` of a Sequelize default scope)
//   3. `masked` when its name is the one of a secret (password, token, hash, secret, salt, api key...)
//   4. `read` when the ORM writes it itself (createdAt, updatedAt, deletedAt of its `timestamps`)
//   5. `write`
//
// -> [{ field: '<slug>.<field>', access }]: the fields closed by 2 and 3, which nobody asked for.
// Never throws.
const readFieldAccess = (conf, api, input, warn) => {
  const closedByDefault = [];
  const settings = isPlainObject(input) ? input : {};

  conf.models.filter(modelConfig => !!modelConfig.model).forEach(modelConfig => {
    const slug = modelConfig.slug;
    const levels = {};
    try {
      const { properties, primaryKeys } = describe(api, modelConfig);
      const paths = properties.map(property => property.path);
      const unselected = typeof api.getUnselectedFields === 'function' ? api.getUnselectedFields(modelConfig.model) || [] : [];
      const managed = typeof api.getManagedFields === 'function' ? api.getManagedFields(modelConfig.model) || [] : [];
      const isPrimaryKey = name => name === '_id' || primaryKeys.includes(name);

      // What the configuration says: name -> level. A nested object can be named as a whole
      // ("profile" for "profile.phone")
      const declared = new Map();
      const declaredFields = isPlainObject(settings[slug]) && Array.isArray(settings[slug].fields) ? settings[slug].fields : [];
      declaredFields
        .filter(field => isPlainObject(field) && typeof field.name === 'string' && typeof field.access !== 'undefined')
        .forEach(field => {
          const where = `modelSettings.${slug}.fields: "access" of "${str(field.name, 200)}"`;
          if (!fieldRules.LEVELS.includes(field.access)) {
            warn(`${where} must be one of ${fieldRules.LEVELS.map(level => `'${level}'`).join(', ')}, ignored`);
          }
          else if (isPrimaryKey(field.name) && !['write', 'read'].includes(field.access)) {
            warn(`${where}: the field identifies the items, it can only be 'write' or 'read', ignored`);
          }
          else if (paths.some(path => fieldRules.covers(field.name, path))) {
            declared.set(field.name, field.access);
          }
        });

      properties.forEach(property => {
        const path = property.path;
        // The closest declared name: "profile.phone" before "profile"
        const name = Array.from(declared.keys())
          .filter(candidate => fieldRules.covers(candidate, path))
          .sort((a, b) => b.length - a.length)[0];
        let level = 'write';
        if (name) {
          level = declared.get(name);
        }
        else if (!isPrimaryKey(path) && unselected.includes(path)) {
          level = 'hidden';
        }
        else if (!isPrimaryKey(path) && fieldRules.looksSensitive(property)) {
          level = 'masked';
        }
        else if (managed.includes(path)) {
          level = 'read';
        }
        if (level !== 'write') {
          levels[path] = level;
          // Only the fields whose value is withheld are worth a line in the console
          if (!name && level !== 'read') {
            closedByDefault.push({ field: `${slug}.${path}`, access: level });
          }
        }
      });
    }
    catch(e) {
      warn(`modelSettings.${slug}: the access to the fields could not be read: ${e && e.message}`);
    }
    modelConfig.fieldAccess = fieldRules.createAccess(levels);
  });

  return closedByDefault;
};

// The `modelSettings` option ----------------------------------------------------------

// -> { settings, keys, overview, queries }: what the host app declared for a model, the names of
// the settings it gave, the blocks of its overview page and their queries. `warn(message)` for
// what is ignored.
const cleanModelSettings = (conf, api, modelConfig, input, warn) => {
  const slug = modelConfig.slug;
  const zeroConfig = zeroConfigSettings(api, modelConfig);
  const paths = describe(api, modelConfig).properties.map(property => property.path);
  const actionCodes = (modelConfig.actions || []).map(action => action.code);

  const access = fieldRules.accessOf(modelConfig);
  const knownField = (name, where) => {
    if (paths.includes(name)) {
      return true;
    }
    // A hidden field is not described: nothing to say about it in `fields`, where it is declared hidden
    const isHidden = access.hidden.some(path => fieldRules.covers(name, path) || fieldRules.covers(path, name));
    if (isHidden && where !== 'fields') {
      warn(`modelSettings.${slug}.${where}: "${name}" is a hidden field, ignored`);
    }
    else if (!isHidden) {
      warn(`modelSettings.${slug}.${where}: unknown field "${name}", ignored`);
    }
    return false;
  };
  // The name of an item is shown wherever it is referenced: never a field whose value is masked
  const canNameItems = name => {
    if (!fieldRules.isUnreadable(access, name)) {
      return true;
    }
    warn(`modelSettings.${slug}.reference_fields: "${name}" is a masked field, ignored`);
    return false;
  };
  const knownAction = (code, where) => {
    if (actionCodes.includes(code)) {
      return true;
    }
    warn(`modelSettings.${slug}.${where}: unknown action "${code}", ignored`);
    return false;
  };

  const settings = { fields: [], actions: [] };
  const keys = SETTINGS_KEYS.filter(key => typeof input[key] !== 'undefined');

  if (typeof input.singular_name !== 'undefined') {
    settings.singular_name = str(input.singular_name, 100) || slug;
  }
  if (typeof input.plural_name !== 'undefined') {
    settings.plural_name = str(input.plural_name, 100) || slug;
  }
  if (typeof input.reference_fields !== 'undefined') {
    settings.reference_fields = strArray(input.reference_fields, MAX_ITEMS)
      .filter(name => knownField(name, 'reference_fields') && canNameItems(name));
  }
  if (typeof input.item_view_fields !== 'undefined') {
    settings.item_view_fields = strArray(input.item_view_fields, MAX_ITEMS).filter(name => knownField(name, 'item_view_fields'));
  }

  // Columns: field names, or { type: 'field' | 'action', name }
  if (typeof input.list_view_fields !== 'undefined') {
    const columns = Array.isArray(input.list_view_fields) ? input.list_view_fields : [];
    settings.list_view_fields = columns
      .map(column => (typeof column === 'string' ? { type: 'field', name: column } : column))
      .filter(column => isPlainObject(column) && typeof column.name === 'string')
      .map(column => ({ type: column.type === 'action' ? 'action' : 'field', name: str(column.name, 200) }))
      .filter(column => (column.type === 'action' ? knownAction(column.name, 'list_view_fields') : knownField(column.name, 'list_view_fields')))
      .slice(0, MAX_ITEMS)
      .map(column => ({ _id: stableId('column', slug, column.type, column.name), ...column }));
  }

  if (typeof input.fields !== 'undefined') {
    const fields = Array.isArray(input.fields) ? input.fields : [];
    settings.fields = fields
      .filter(field => isPlainObject(field) && typeof field.name === 'string' && knownField(field.name, 'fields'))
      .slice(0, MAX_ITEMS)
      .map(field => {
        const item = { _id: stableId('field', slug, field.name), name: str(field.name, 200) };
        if (typeof field.display_name !== 'undefined') {
          item.display_name = str(field.display_name, 200);
        }
        if (typeof field.display_type !== 'undefined') {
          if (DISPLAY_TYPES.includes(field.display_type)) {
            item.display_type = field.display_type;
          }
          else {
            warn(`modelSettings.${slug}.fields: unknown display_type "${str(field.display_type, 50)}" for "${item.name}" (${DISPLAY_TYPES.join(', ')}), ignored`);
          }
        }
        if (typeof field.currency_code !== 'undefined') {
          item.currency_code = str(field.currency_code, 10);
        }
        if (typeof field.amounts_in_cents !== 'undefined') {
          item.amounts_in_cents = field.amounts_in_cents === true;
        }
        return item;
      });
  }

  if (typeof input.actions !== 'undefined') {
    const actions = Array.isArray(input.actions) ? input.actions : [];
    settings.actions = actions
      .filter(action => isPlainObject(action) && typeof action.code === 'string' && knownAction(action.code, 'actions'))
      .slice(0, MAX_ITEMS)
      .map(action => {
        const item = { _id: stableId('action', slug, action.code), code: str(action.code, 200) };
        if (typeof action.label !== 'undefined') {
          item.label = str(action.label, 200);
        }
        if (typeof action.is_inline !== 'undefined') {
          item.is_inline = action.is_inline === true;
        }
        if (isPlainObject(action.inline_conf)) {
          item.inline_conf = {
            variant: str(action.inline_conf.variant, 50) || 'primary',
            label: str(action.inline_conf.label, 200)
          };
        }
        return item;
      });
  }

  // The "Overview" tab of a record: fields of the record, charts and lists
  const overview = typeof input.overview === 'undefined'
    ? { items: [], queries: [] }
    : blocks.readBlocks(conf, input.overview, {
      section: 'model_overview',
      sectionId: slug,
      key: slug,
      where: `modelSettings.${slug}.overview`,
      fieldPaths: paths
    }, warn);

  // No valid column: the guessed ones are kept
  const validKeys = keys.includes('list_view_fields') && settings.list_view_fields.length === 0
    ? keys.filter(key => key !== 'list_view_fields')
    : keys;
  if (validKeys.length !== keys.length) {
    warn(`modelSettings.${slug}.list_view_fields: no valid column, ignored`);
  }

  return { settings, keys: validKeys, overview: overview.items, queries: overview.queries };
};

// -> Map slug -> { settings, keys }. Never throws: what is wrong is reported and skipped.
const readModelSettings = (conf, api, input, warn) => {
  const declared = new Map();
  if (typeof input === 'undefined' || input === null) {
    return declared;
  }
  if (!isPlainObject(input)) {
    warn('the "modelSettings" option must be an object { <model slug>: settings }, ignored');
    return declared;
  }
  Object.keys(input).forEach(slug => {
    const modelConfig = conf.models.find(m => m.slug === slug);
    if (!modelConfig) {
      warn(`modelSettings.${slug}: unknown model (${conf.models.map(m => m.slug).join(', ')}), ignored`);
      return;
    }
    if (!isPlainObject(input[slug])) {
      warn(`modelSettings.${slug} must be an object, ignored`);
      return;
    }
    try {
      declared.set(slug, cleanModelSettings(conf, api, modelConfig, input[slug], warn));
    }
    catch(e) {
      warn(`modelSettings.${slug} could not be read: ${e && e.message}`);
    }
  });
  return declared;
};

// The `dashboards` option --------------------------------------------------------------

// -> [{ _id, name, slug, order, blocks: [grid item], queries }]. Never throws.
const readDashboards = (conf, input, warn) => {
  if (typeof input === 'undefined' || input === null) {
    return [];
  }
  if (!Array.isArray(input)) {
    warn('the "dashboards" option must be an array, ignored');
    return [];
  }
  const slugs = [];
  const dashboards = [];

  input.slice(0, MAX_DASHBOARDS).forEach((dashboard, index) => {
    const name = isPlainObject(dashboard) ? str(dashboard.name, 100) : '';
    if (!name) {
      warn(`dashboards[${index}]: a dashboard needs a "name", ignored`);
      return;
    }

    const slug = (slugify(str(dashboard.slug, 80) || name).replace(/_/g, '-') || 'dashboard').slice(0, 80);
    if (slugs.includes(slug)) {
      warn(`dashboards[${index}]: another dashboard already has the slug "${slug}", ignored (give it a "slug")`);
      return;
    }
    slugs.push(slug);
    // Same id in every environment
    const id = stableId('dashboard', slug);
    const read = blocks.readBlocks(conf, typeof dashboard.blocks === 'undefined' ? [] : dashboard.blocks, {
      section: 'dashboard',
      sectionId: id,
      key: slug,
      where: `dashboards[${index}].blocks`
    }, warn);

    dashboards.push({ _id: id, name, slug, order: dashboards.length, blocks: read.items, queries: read.queries });
  });

  return dashboards;
};

// Every query of the configuration, by block id: what `POST /blocks/:id/query` runs.
// -> Map id -> { type, query, defaultTimeframe, dashboard?: slug, model?: slug }
const indexQueries = conf => {
  const index = new Map();
  conf.dashboards.forEach(dashboard => {
    dashboard.queries.forEach(entry => index.set(entry.id, { ...entry, dashboard: dashboard.slug }));
  });
  conf.modelSettings.forEach((declared, slug) => {
    declared.queries.forEach(entry => index.set(entry.id, { ...entry, model: slug }));
  });
  return index;
};

module.exports = {
  guessReferenceFields,
  guessListViewFields,
  zeroConfigSettings,
  effectiveSettings,
  readFieldAccess,
  readModelSettings,
  readDashboards,
  indexQueries
};
