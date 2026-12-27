let cache = {};

// Readable name from a model slug, used when no name is configured for the model
// ex: "order_items" => "Order items" (plural), "Order item" (singular)
export const humanizeSlug = (slug = "", type = "plural") => {
  let name = String(slug).replace(/[_-]+/g, " ").trim();
  if (type === "singular") {
    if (/ies$/i.test(name)) {
      name = name.replace(/ies$/i, "y");
    } else if (/(ss|us|is)$/i.test(name)) {
      // address, status, analysis: not a plural form
    } else if (/(ches|shes|xes|sses)$/i.test(name)) {
      name = name.replace(/es$/i, "");
    } else if (/s$/i.test(name)) {
      name = name.replace(/s$/i, "");
    }
  }
  return name.charAt(0).toUpperCase() + name.slice(1);
};

const cacheHelper = {
  reset: () => {
    cache = {};
  },
  set: (attr, data) => {
    cache[attr] = data;
  },
  get(attr) {
    return cache[attr];
  },
  remove(attr) {
    delete cache[attr];
  },
  getModelConfig(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel || null;
  },
  getModelKeys(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel ? matchingModel.properties : [];
  },
  getModelRelationships(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel ? matchingModel.relationships : [];
  },
  getModelActions(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel && matchingModel.actions ? matchingModel.actions : [];
  },
  getModelSegments(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel && matchingModel.segments ? matchingModel.segments : [];
  },
  getModelUI(model) {
    const matchingModel = cache.models.find((m) => m.slug === model);
    return matchingModel && matchingModel.perm_ui ? matchingModel.perm_ui : {};
  },
  // Admins: settings, dashboards edition, users
  isAdmin() {
    return cache.role === "admin";
  },
  getModelHumanName(modelSlug, type = "plural") {
    const matchingModel = cache.models.find((m) => m.slug === modelSlug);
    const attr = type === "plural" ? "plural_name" : "singular_name";
    const configuredName = matchingModel ? matchingModel[attr] : null;
    // The API sets the slug as default name: only a name different from the slug has been configured
    return configuredName && configuredName !== modelSlug ? configuredName : humanizeSlug(modelSlug, type);
  },
};

export default cacheHelper;
