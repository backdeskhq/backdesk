import FileDownload from "js-file-download";
import _ from "lodash";
import cacheHelper from "./cache";
import api from "./api";
import utils from "./utils";
import { basePath } from "./runtime";
import { STORAGE_PREFIX } from "../brand";
import { t } from "../i18n";

const modelsUtils = {
  getModelListViewFields(modelSlug) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    // Only first level fields by default
    const defaultKeys = cacheHelper
      .getModelKeys(modelSlug)
      .filter((key) => !key.path.includes("."))
      .map((k) => k.path);

    if (
      modelConfig &&
      modelConfig.list_view_fields &&
      Array.isArray(modelConfig.list_view_fields) &&
      modelConfig.list_view_fields.length
    ) {
      return modelConfig.list_view_fields;
    }
    return defaultKeys;
  },

  getModelItemViewFields(modelSlug) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    // All fields by default for item view
    const defaultKeys = cacheHelper.getModelKeys(modelSlug).map((k) => k.path);

    if (
      modelConfig &&
      modelConfig.item_view_fields &&
      Array.isArray(modelConfig.item_view_fields) &&
      modelConfig.item_view_fields.length
    ) {
      return modelConfig.item_view_fields;
    }
    return defaultKeys;
  },

  getModelsRefFields() {
    const modelsConfig = cacheHelper.get("models");

    const refFields = {};
    modelsConfig.forEach((mc) => {
      if (mc.reference_fields.length === 0) {
        return;
      }
      if (mc.reference_fields) {
        refFields[mc.slug] = mc.reference_fields.join(" ");
      }
    });

    return refFields;
  },

  getModelsInlineActions(modelSlug, onlyActionCode = false) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    if (modelConfig?.actions?.length) {
      const filtered = modelConfig.actions.filter((a) => a.is_inline === true);
      return onlyActionCode ? filtered.map((a) => a.code) : filtered;
    }
    return [];
  },

  getModelsPropertiesFlat() {
    const modelsConfig = cacheHelper.get("models");

    const fields = [];
    modelsConfig.forEach((model) => {
      model.properties.forEach((modelProp) => {
        fields.push({
          model: model.slug,
          path: modelProp.path,
        });
      });
    });

    return fields;
  },

  getModelsActionsFlat() {
    const modelsConfig = cacheHelper.get("models");

    const fields = [];
    modelsConfig.forEach((model) => {
      model.actions.forEach((modelProp) => {
        fields.push({
          model: model.slug,
          code: modelProp.code,
          label: modelProp.label,
        });
      });
    });

    return fields;
  },

  getModelsSegmentsFlat() {
    const modelsConfig = cacheHelper.get("models");

    const fields = [];
    modelsConfig.forEach((model) => {
      model.segments.forEach((modelProp) => {
        fields.push({
          model: model.slug,
          code: modelProp.code,
          label: modelProp.label,
        });
      });
    });

    return fields;
  },

  cleanFilterRule: (ruleSet) => {
    // Manage id reference object
    if (ruleSet.value && _.isObject(ruleSet.value) && ruleSet.value.label && ruleSet.value.value) {
      return { ...ruleSet, value: ruleSet.value.value };
    }
    return ruleSet;
  },

  getCleanFilters: (filters) => {
    const cleanFilters = { ...filters };
    cleanFilters.list = cleanFilters.list.map((filter) => {
      return filter.list ? modelsUtils.getCleanFilters(filter) : modelsUtils.cleanFilterRule(filter);
    });
    return cleanFilters;
  },

  // Rows per page of the data lists
  ROWS_PER_PAGE_OPTIONS: [25, 50, 75, 100, 250, 500, 1000],
  DEFAULT_ROWS_PER_PAGE: 25,

  // A value from the url or an old link (ex: 10, removed option) falls back to the default
  getSafeRowsPerPage(rows) {
    const value = parseInt(rows);
    return modelsUtils.ROWS_PER_PAGE_OPTIONS.includes(value) ? value : modelsUtils.DEFAULT_ROWS_PER_PAGE;
  },

  // Rows per page chosen by the user, remembered per mount path and model in the browser
  getRowsPerPageStorageKey(modelSlug) {
    return `${STORAGE_PREFIX}rows_per_page_${basePath}_${modelSlug}`;
  },
  getStoredRowsPerPage(modelSlug) {
    try {
      const stored = localStorage.getItem(modelsUtils.getRowsPerPageStorageKey(modelSlug));
      return stored ? modelsUtils.getSafeRowsPerPage(stored) : modelsUtils.DEFAULT_ROWS_PER_PAGE;
    } catch (e) {
      return modelsUtils.DEFAULT_ROWS_PER_PAGE;
    }
  },
  storeRowsPerPage(modelSlug, rows) {
    try {
      localStorage.setItem(modelsUtils.getRowsPerPageStorageKey(modelSlug), modelsUtils.getSafeRowsPerPage(rows));
    } catch (e) {
      // Storage unavailable (private browsing): the default is used next time
    }
  },

  // Sort of the data lists, in the url as "field:asc" or "field:desc"
  parseSort(value) {
    if (!value || typeof value !== "string") {
      return null;
    }
    const [field, direction] = value.split(":");
    if (!field || !["asc", "desc"].includes(direction)) {
      return null;
    }
    return { field, direction };
  },
  stringifySort(order) {
    return order && order.field ? `${order.field}:${order.direction}` : "";
  },

  // Field label: the configured display name, or a readable version of the field name
  // Access level of a field (`access` in the fields of the modelSettings option):
  // "write" (the default), "read", "reveal" or "masked". A hidden field is not described at all.
  getFieldAccess(modelSlug, key) {
    const property = cacheHelper.getModelKeys(modelSlug).find((field) => field.path === key);
    return (property && property.access) || "write";
  },

  // Only the fields at the "write" level have an editor
  isWritableField(modelSlug, key) {
    return modelsUtils.getFieldAccess(modelSlug, key) === "write";
  },

  // A masked field cannot be filtered nor sorted on: the server refuses it
  isQueryableField(modelSlug, key) {
    return !["reveal", "masked"].includes(modelsUtils.getFieldAccess(modelSlug, key));
  },

  getFieldLabel(modelSlug, key) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    const match = modelConfig && modelConfig.fields ? modelConfig.fields.find((field) => field.name === key) : null;
    return match && match.display_name ? match.display_name : utils.humanizeFieldName(key);
  },

  getModelData({ model, search = "", segment = "all", filters = {}, page = 1, rowsPerPage = 25, order = null }) {
    const currentModelSegments = cacheHelper.getModelSegments(model);
    const listViewFields = modelsUtils.getModelListViewFields(model);

    const queryParams = {};

    if (page && parseInt(page) > 1) {
      queryParams.page = parseInt(page);
    }

    // Always sent: the server uses 10 rows when there is no value
    queryParams.rows = modelsUtils.getSafeRowsPerPage(rowsPerPage);

    // Sort, sent as order[0][0]=field&order[0][1]=DESC: the format the server connectors read
    if (order && order.field) {
      queryParams["order[0][0]"] = order.field;
      queryParams["order[0][1]"] = order.direction === "desc" ? "DESC" : "ASC";
    }

    if (search) {
      queryParams.search = search;
    }

    if (currentModelSegments) {
      const matchingSegment = currentModelSegments.find((ms) => ms.code === segment);
      if (matchingSegment) {
        queryParams.segment = { type: "code", data: matchingSegment.code };
      }
    }

    if (filters && filters.list && filters.list.length && !_.isEmpty(filters.list[0])) {
      queryParams.filters = modelsUtils.getCleanFilters(filters);
    }

    const safeListViewFields = listViewFields.map((element) =>
      typeof element === "string" ? { type: "field", name: element } : element
    );
    const modelFields = safeListViewFields.filter((element) => element.type === "field").map((element) => element.name);
    const inlineActions = safeListViewFields
      .filter((element) => element.type === "action")
      .map((element) => element.name);

    return api.get(`/models/${model}`, {
      params: queryParams,
      headers: {
        "AM-Model-Fields": JSON.stringify(modelFields),
        "AM-Inline-Actions": JSON.stringify(inlineActions),
      },
    });
  },

  getModelItemData(modelSlug, itemId) {
    const itemViewFields = modelsUtils.getModelItemViewFields(modelSlug);

    return api.get(`/models/${modelSlug}/${itemId}`, {
      headers: {
        "AM-Model-Fields": JSON.stringify(itemViewFields),
      },
    });
  },

  // Items CSV export -------------------------------------------------------------------

  // Every item of a list as it is searched, filtered and cut by a segment (10,000 at most).
  // -> { count, truncated }: how many items are in the file, and whether the list had more
  exportListCSV({ model, search = "", segment = "all", filters = {} }) {
    const data = { all: true };
    if (search) {
      data.search = search;
    }
    if (segment && segment !== "all") {
      data.segment = segment;
    }
    if (filters && filters.list && filters.list.length && !_.isEmpty(filters.list[0])) {
      data.filters = modelsUtils.getCleanFilters(filters);
    }
    // The columns of the list: the search goes through the references they show
    data.fields = modelsUtils
      .getModelListViewFields(model)
      .map((element) => (typeof element === "string" ? { type: "field", name: element } : element))
      .filter((element) => element.type === "field")
      .map((element) => element.name);
    return api.post(`/models/${model}/export_csv`, { data }).then((response) => {
      FileDownload(response.data, response.filename);
      return { count: response.count, truncated: response.truncated === true };
    });
  },

  exportItemsCSV(modelSlug, ids) {
    return api.post(`/models/${modelSlug}/export_csv`, { data: { ids } }).then((response) => {
      FileDownload(response.data, response.filename);
    });
  },

  // Item deletion ----------------------------------------------------------------------

  deleteModelItems(modelSlug, ids) {
    // Remove from cache
    cacheHelper.remove(`state_copy_${modelSlug}`);

    const postData = { ids };

    // Axios delete only accept body via a data param
    return api.delete(`/models/${modelSlug}`, { data: postData });
  },

  executeAction(modelSlug, actionSlug, ids, data) {
    const actionEndpoint = `/models/${modelSlug}/actions/${actionSlug}`;

    // Remove from cache
    cacheHelper.remove(`state_copy_${modelSlug}`);

    // Make request
    return api.post(actionEndpoint, { item_ids: ids, data })
      .then((response) => {
        // Show success notif
        const successMessage = response.message || t("Your request has been successfully processed");

        // If this is a download
        if (response && response.action === "download") {
          FileDownload(response.data, response.filename);
        }
        // If this is new tab action
        else if (response && response.action === "open_tab") {
          window.open(response.link, "_blank");
        }

        // Do we need a data reload
        const needReload = response && response.reload === true;


        return { needReload, successMessage };
      })
      .catch((response) => {
        // Default error message
        let errorMessage = "";

        let toPutInState = {
          executingAction: false,
        };

        if (response && response.response && response.response.data && response.response.data.form) {
          // Create the form
          toPutInState = {
            executingAction: false,
            showActionForm: true,
            actionFormConfig: response.response.data.form,
            ongoingActionRequestCode: actionSlug,
          };
        } else {
          errorMessage = t("An error occured");
          if (response && response.response && response.response.data && response.response.data.message) {
            errorMessage = t(response.response.data.message);
          } else if (
            response &&
            response.response &&
            response.response.data &&
            response.response.data.code &&
            response.response.data.code === "not_authorized"
          ) {
            errorMessage = t("You are not authorized to execute this action");
          }
        }

        throw { toPutInState, errorMessage };
      });
  },

  getModelActions(modelSlug, ids, target) {

    const params = {
      params: { ids, target },
    };

    return api.get(`/models/${modelSlug}/actions`, params);
  },

  getModelItemPath(modelSlug, itemId, addDefaultSection = true, segment = "all") {
    // null for a model hidden to the user or removed from the server
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    const defaultSection = modelConfig && modelConfig.have_overview === true ? "overview" : "details";
    return `/data/${modelSlug}/${segment}/item/${itemId}${
      addDefaultSection ? `/${defaultSection}` : ""
    }`;
  },

  getDataRootPath() {
    return "/data";
  },

  getDbNativeId() {
    const refAttributeByDatabases = {
      mysql: "id",
      postgresql: "id",
      sqlite: "id",
      mongodb: "_id",
    };

    const projectDatabase = cacheHelper.get("app").database;
    return refAttributeByDatabases[projectDatabase];
  },

  getModelIdField(modelSlug) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    return modelConfig ? modelConfig.idField : "";
  },

  getModelPrimaryKeys(modelSlug) {
    const modelConfig = cacheHelper.getModelConfig(modelSlug);
    return modelConfig ? modelConfig.primaryKeys : [];
  },

  // Item creation ----------------------------------------------------------------------

  saveModelEntry(modelSlug, data) {
    return api.post(`/models/${modelSlug}/create`, { data });
  },

  // Item update ------------------------------------------------------------------------

  updateModelEntry(modelSlug, itemId, data) {
    return api.put(`/models/${modelSlug}/${itemId}`, { data });
  },

  getAutocomplete(modelSlug, search) {
    return api.get(`/models/${modelSlug}/autocomplete`, {
      params: {
        s: search,
      },
    });
  },

  // Can be composite keys
  getModelRefs(modelSlug, ids) {
    const refFields = modelsUtils.getModelsRefFields();

    // If there is no ref field for the model, dont make the request
    if (!refFields[modelSlug]) {
      return new Promise((resolve) => {
        const reqData = {
          data: ids.map((id) => ({
            value: id,
            label: id,
          })),
        };

        // Return data as it was the real request
        resolve(reqData);
      });
    }

    return api.get(`/models/${modelSlug}/refs`, {
      params: {
        ids,
      },
    });
  },

  getItemHumanTitle(modelSlug, itemId, data) {
    const refFields = modelsUtils.getModelsRefFields();

    let label = itemId;
    if (refFields && refFields[modelSlug]) {
      label = refFields[modelSlug].replace(/[a-z._]+/gi, (word) => {
        return _.get(data, word);
      });
    }
    return label;
  },

  // Model name to be used in a sentence (lowercase)
  getName(modelSlug, type = "singular") {
    return cacheHelper.getModelHumanName(modelSlug, type === "singular" ? "singular" : "plural").toLowerCase();
  },
};

export default modelsUtils;
