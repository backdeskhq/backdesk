import React from "react";
import { useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { useToast } from "@/ui";
import { t, tn } from "@/i18n";

import queryString from "query-string";
import _ from "lodash";

import modelsUtils from "../helpers/models";
import cacheHelper from "../helpers/cache";

import DataTable from "./DataTable";
import ListFooter from "./ListFooter";

// Presentation: toolbar, selection bar, layout
import ListToolbar from "./ListToolbar";
import SelectionBar from "./SelectionBar";
import ListLayout from "./ListLayout";

import FiltersModal from "../modals/FiltersModal";
import FilterChips from "../filters/FilterChips";
import { cleanFilters } from "../filters/QueryBuilderLines";
import RequestErrorModal from "../modals/RequestErrorModal";
import NeedFieldsModal from "../modals/NeedFieldsModal";

import utils from "../helpers/utils";
import confirmDialog from "../helpers/confirm";
const defaultFilters = { operator: "and", list: [{}] };

function useMergeState(initialState) {
  const [state, setState] = React.useState(initialState);
  const setMergedState = (newState) => setState((prevState) => Object.assign({}, prevState, newState));
  return [state, setMergedState];
}

const DataList = ({ modelSlug, baseFilter = null, isolatedMode = false }) => {
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const location = useLocation();
  const params = useParams();
  const toast = useToast();
  // Embedded in another page (relations of an item, dashboard widget): natural height
  const isEmbedded = isolatedMode || !!baseFilter;
  // Dashboard widget (isolated mode): a prepared view, without search, filters nor selection, in a card of a fixed
  // height (the table scrolls above its footer). Its "View all" link opens the full list
  const [state, setState] = useMergeState({
    data: [],
    loadingData: true,

    needReload: false,

    actions: [],
    loadingActions: false,
    executingAction: false,
    ongoingCustomAction: null,

    error: "",

    count: 0,
    pagination: null,

    page: 1,
    rowsPerPage: modelsUtils.DEFAULT_ROWS_PER_PAGE,
    order: null,
    segment: "",
    search: "",
    isolatedModeSearch: "",
    appliedFiltersData: defaultFilters,

    showRequestErrorModal: false,

    showFilters: false,
    showActionForm: false,
  });

  // To keep the state in memory
  const stateRef = React.useRef();

  // Database ref attribute
  const modelIdField = modelsUtils.getModelIdField(modelSlug);
  const modelSetting = cacheHelper.getModelConfig(modelSlug);
  const modelInlineActions = _.keyBy(modelSetting.actions || [], "code");

  const init = () => {
    let defaultSegment = "all";
    if (params.segment) {
      defaultSegment = params.segment;
    }

    let stateToApply = {
      needReload: true,
      segment: defaultSegment,
      search: "",
      // The filters live in the url (a list can be reloaded, bookmarked and shared with them)
      appliedFiltersData: defaultFilters,
      page: 1,
      rowsPerPage: modelsUtils.getStoredRowsPerPage(modelSlug),
      order: null,
    };

    // Get params from url
    if (location && location.search) {
      const queryParams = queryString.parse(location.search) || {};
      if (queryParams.search) {
        stateToApply.search = queryParams.search;
      }
      if (queryParams.page) {
        stateToApply.page = queryParams.page;
      }
      if (queryParams.rows) {
        stateToApply.rowsPerPage = modelsUtils.getSafeRowsPerPage(queryParams.rows);
      }
      if (queryParams.sort) {
        stateToApply.order = modelsUtils.parseSort(queryParams.sort);
      }
      // The applied filters, also given by the "View all" link of a dashboard widget
      if (queryParams.filters) {
        try {
          stateToApply.appliedFiltersData = JSON.parse(queryParams.filters);
        } catch (e) {
          // Malformed: the list without filters
        }
      }
    }

    // Get state copy
    const stateCopy = cacheHelper.get(`state_copy_${modelSlug}`);
    const isItABackHistory = navigationType === "POP" && !!stateCopy;

    setState(isItABackHistory ? stateCopy : stateToApply);
  };

  const initIsolated = () => {
    let stateToApply = {
      needReload: true,
      segment: "all",
      search: state.isolatedModeSearch || "",
      page: state.page > 1 ? state.page : 1,
      rowsPerPage: modelsUtils.getSafeRowsPerPage(state.rowsPerPage),
      order: state.order || null,
    };

    setState(stateToApply);
  };

  const getModelData = () => {
    // Set loading
    setState({ loadingData: true });

    // Build filters
    let filters = state.appliedFiltersData;
    if (baseFilter) {
      filters = JSON.parse(JSON.stringify(baseFilter));
      if (
        state.appliedFiltersData &&
        state.appliedFiltersData.list &&
        state.appliedFiltersData.list.length &&
        !_.isEmpty(state.appliedFiltersData.list[0])
      ) {
        filters.list.push(state.appliedFiltersData);
      }
    }

    modelsUtils
      .getModelData({
        model: modelSlug,
        search: state.search,
        segment: state.segment,
        filters: filters,
        page: state.page,
        rowsPerPage: state.rowsPerPage,
        order: state.order,
      })
      .then(({ data, pagination, count }) => {
        // Default to false
        // Important to set and not to be undefined for the Checkbox component to be up to date :)
        // https://github.com/chakra-ui/chakra-ui/issues/2428
        data.forEach((d) => (d.isChecked = false));

        const timeoutValue = import.meta.env.DEV ? 250 : 0;
        setTimeout(() => {
          setState({
            data,
            pagination,
            count,
            actions: [], // Reset actions just to be 1000% sure
            loadingData: false,
            needReload: false,
          });
        }, timeoutValue);
      })
      .catch((e) => {
        let errorMessage = t("An error occured");
        if (e.response && e.response.data && e.response.data.message) {
          errorMessage = e.response.data.message;
        } else if (e.response && e.response.data && e.response.data.code && e.response.data.code === "not_authorized") {
          errorMessage = t("You are not authorized to access this data");
        }

        setState({
          error: errorMessage,
          isBackendUnreachable: !e.response,
          showRequestErrorModal: true,
          loadingData: false,
          needReload: false,
        });
      });
  };

  const getFiltersCount = () => {
    if (state.appliedFiltersData.list.length) {
      const newList = state.appliedFiltersData.list.filter((filter) => filter.field && filter.operator);

      return newList.length ? ` (${newList.length})` : "";
    }
    return "";
  };

  const handleCheckboxChange = (event, itemId) => {
    const newData = state.data.map((d, k) => {
      return d[modelIdField] === itemId ? { ...d, isChecked: event.target.checked } : d;
    });

    setState({ data: newData });
  };

  const getAvailableActions = () => {
    const ids = state.data
      .filter((d) => d.isChecked)
      .map((d) => d[modelIdField])
      .join(",");

    if (!ids) {
      setState({ actions: [] });
      return;
    }

    setState({ loadingActions: true });

    modelsUtils
      .getModelActions(modelSlug, ids, "bulk")
      .then(({ list }) => {
        setTimeout(() => {
          // Merge the UI config about actions if exists
          const actions = list.map((action) => {
            return modelInlineActions[action.code] ? { ...action, ...modelInlineActions[action.code] } : action;
          });
          setState({
            actions,
            loadingActions: false,
          });
        }, 300);
      })
      .catch(() => {
        // Do not leave the actions button loading forever
        setState({ actions: [], loadingActions: false });
      });
  };

  const isMasterCheckboxChecked = () => {
    if (!state.data || !state.data.length || state.loadingData) {
      return false;
    }
    let bool = true;
    state.data.forEach((d) => {
      if (!d.isChecked) {
        bool = false;
      }
    });
    return bool;
  };

  const handleMasterCheckboxChange = () => {
    const hasChecked = state.data.find((d) => d.isChecked === true);
    const newData = state.data.map((d) => {
      return { ...d, isChecked: !hasChecked };
    });
    setState({ data: newData });
  };

  const getSelectedCount = () => {
    return _.countBy(state.data, (d) => d.isChecked).true;
  };

  const saveState = () => {
    const currState = stateRef.current;
    cacheHelper.set(`state_copy_${modelSlug}`, JSON.parse(JSON.stringify(currState)));
  };

  // The filters stay in the url when the page, the rows per page, the search or the sort change
  const keepFilters = (queryParams, newQueryParams) => {
    if (queryParams.filters) {
      newQueryParams.filters = queryParams.filters;
    }
  };

  const goToPage = (page) => {
    if (isolatedMode) {
      setState({ page });
      return;
    }

    if (state.pagination && page !== state.pagination.current) {
      const queryParams = queryString.parse(location.search) || {};

      const newQueryParams = {};

      // Search
      if (queryParams.search) {
        newQueryParams.search = queryParams.search;
      }
      keepFilters(queryParams, newQueryParams);

      // Page
      if (page > 1) {
        newQueryParams.page = page;
      }

      // Rows per page (not in the url when it is the default value)
      if (queryParams.rows && modelsUtils.getSafeRowsPerPage(queryParams.rows) !== modelsUtils.DEFAULT_ROWS_PER_PAGE) {
        newQueryParams.rows = queryParams.rows;
      }

      // Sort
      if (queryParams.sort) {
        newQueryParams.sort = queryParams.sort;
      }

      const searchString = queryString.stringify(newQueryParams);

      navigate({ search: searchString });
    }
  };

  const setRowsPerPage = (rows) => {
    // Remembered for the next visits of this model
    modelsUtils.storeRowsPerPage(modelSlug, rows);

    if (isolatedMode) {
      setState({ rowsPerPage: rows });
      return;
    }

    if (state.pagination && rows !== state.pagination.rows_per_page) {
      const queryParams = queryString.parse(location.search) || {};

      const newQueryParams = {};

      // Search
      if (queryParams.search) {
        newQueryParams.search = queryParams.search;
      }
      keepFilters(queryParams, newQueryParams);

      // Page
      if (queryParams?.page > 1) {
        newQueryParams.page = queryParams.page;
      }

      // Rows per page (not in the url when it is the default value)
      if (rows !== modelsUtils.DEFAULT_ROWS_PER_PAGE) {
        newQueryParams.rows = rows;
      }

      // Sort
      if (queryParams.sort) {
        newQueryParams.sort = queryParams.sort;
      }

      const searchString = queryString.stringify(newQueryParams);

      navigate({ search: searchString });
    }
  };

  const launchSearch = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (isolatedMode) {
      // we use isolatedModeSearch for the isolatedMode
      // to avoid listening to state.search and trigger search
      // for every new character typed
      setState({ isolatedModeSearch: state.search });
      return;
    }

    // New search: back to the first page, the sort is kept
    const newQueryParams = {};
    if (state.search) {
      newQueryParams.search = state.search;
    }
    const currentParams = queryString.parse(location.search) || {};
    if (currentParams.sort) {
      newQueryParams.sort = currentParams.sort;
    }
    keepFilters(currentParams, newQueryParams);

    navigate({ search: queryString.stringify(newQueryParams) });
  };

  // Click on a column header: ascending, then descending, then back to the default order
  const setSort = (field) => {
    let order = { field, direction: "asc" };
    if (state.order && state.order.field === field) {
      order = state.order.direction === "asc" ? { field, direction: "desc" } : null;
    }

    if (isolatedMode) {
      setState({ order, page: 1 });
      return;
    }

    const queryParams = queryString.parse(location.search) || {};
    const newQueryParams = {};

    // Search
    if (queryParams.search) {
      newQueryParams.search = queryParams.search;
    }

    // Rows per page
    if (queryParams.rows) {
      newQueryParams.rows = queryParams.rows;
    }
    keepFilters(queryParams, newQueryParams);

    // Sort (a new sort goes back to the first page)
    if (order) {
      newQueryParams.sort = modelsUtils.stringifySort(order);
    }

    navigate({ search: queryString.stringify(newQueryParams) });
  };

  const applyFilters = (filters) => {
    // Embedded lists (relations of an item, dashboard widgets) share the url of their page: their filters stay local
    if (isEmbedded) {
      setState({ appliedFiltersData: filters, showFilters: false, needReload: true });
      return;
    }

    // In the url, and back to the first page; the search, the sort and the rows per page are kept
    const queryParams = queryString.parse(location.search) || {};
    const newQueryParams = {};
    ["search", "rows", "sort"].forEach((key) => {
      if (queryParams[key]) {
        newQueryParams[key] = queryParams[key];
      }
    });
    const cleaned = cleanFilters(filters);
    if (cleaned.list.length) {
      newQueryParams.filters = JSON.stringify(cleaned);
    }
    const search = queryString.stringify(newQueryParams);
    if (search === location.search.replace(/^\?/, "")) {
      // Nothing changes in the url: nothing would reload the list
      setState({ appliedFiltersData: filters, showFilters: false, needReload: true });
      return;
    }
    setState({ showFilters: false });
    navigate({ search });
  };

  const getSelectedIds = () => {
    const ids = [];
    state.data.forEach((d) => {
      if (d.isChecked) {
        ids.push(d[modelIdField]);
      }
    });
    return ids;
  };

  const getActionsObject = () => {
    const count = getSelectedCount();

    if (count === 0) {
      return [];
    }

    // Add available actions
    return state.actions.map((action) => ({
      label: `${action.label} (${count})`,
      type: action.type || "",
      code: action.code,
      action: () => prepareAjaxRequest(action.code, action.label),
    }));
  };

  const closeActionForm = async () => {
    const confirmed = await confirmDialog({
      title: t("Cancel the action"),
      message: t("Are you sure you want to cancel this action ?"),
      confirmLabel: t("Yes, cancel"),
      cancelLabel: t("No"),
    });
    if (confirmed) {
      setState({
        showActionForm: false,
        ongoingCustomAction: null,
      });
    }
  };

  const prepareAjaxRequest = async (code, actionLabel) => {
    if (state.executingAction) {
      return;
    }

    if (code === "delete") {
      deleteSelectedItems();
    } else if (code === "export_csv") {
      exportCSVSelectedItems();
    } else if (
      await confirmDialog({
        title: actionLabel,
        message: t("Are you sure you want to \"{action}\" ?", { action: actionLabel }),
      })
    ) {
      const ids = state.data.filter((d) => d.isChecked).map((d) => d[modelIdField]);
      initCustomAction(code, ids);
    }
  };

  const initCustomAction = (code, ids) => {
    if (state.ongoingCustomAction) {
      return;
    }

    // Save custom actions params
    setState({
      ongoingCustomAction: {
        code,
        ids,
      },
    });
  };

  React.useEffect(() => {
    if (state.ongoingCustomAction) {
      execCustomAction();
    }
  }, [state.ongoingCustomAction]);

  const execCustomAction = (data = {}) => {
    if (state.executingAction) {
      return;
    }

    setState({
      executingAction: true,
      showActionForm: false,
    });

    // Ids list
    const code = state.ongoingCustomAction.code;
    const ids = state.ongoingCustomAction.ids;

    // Execute the action
    modelsUtils
      .executeAction(modelSlug, code, ids, data)
      .then((response) => {
        setState({
          needReload: true,
          executingAction: false,
          ongoingCustomAction: null,
          // uncheck all checkboxes
          data: state.data.map((d) => ({ ...d, isChecked: false })),
        });

        if (response.successMessage) {
          toast({
            position: "top",
            description: response.successMessage,
            status: "success",
            duration: 5000,
            isClosable: true,
          });
        }
      })
      .catch((response) => {
        // Set new state
        setState(response.toPutInState);

        if (response.errorMessage) {
          toast({
            position: "top",
            description: response.errorMessage,
            status: "error",
            duration: 10000,
            isClosable: true,
          });
        }
      });
  };

  // The whole list, as it is searched, filtered and cut by its segment: not only the rows of the page
  const exportList = () => {
    setState({ exportingList: true });
    modelsUtils
      .exportListCSV({ model: modelSlug, search: state.search, segment: state.segment, filters: state.appliedFiltersData })
      .then(({ count, truncated }) => {
        setState({ exportingList: false });
        toast({
          position: "top",
          description: truncated
            ? t("Only the first {count} items have been exported", { count: utils.formatNumber(count) })
            : tn("{count} item has been exported", "{count} items have been exported", count),
          status: truncated ? "warning" : "success",
          duration: truncated ? 10000 : 5000,
          isClosable: true,
        });
      })
      .catch((e) => {
        setState({ exportingList: false });
        toast({
          position: "top",
          description: utils.getErrorMessage(e),
          status: "error",
          duration: 10000,
          isClosable: true,
        });
      });
  };

  const exportCSVSelectedItems = () => {
    const ids = getSelectedIds();

    if (ids.length === 0) {
      return;
    }

    // Loading
    setState({ executingAction: true });

    // Delete items
    modelsUtils
      .exportItemsCSV(modelSlug, ids)
      .then(() => {
        setState({ executingAction: false });

        // Show notification
        toast({
          position: "top",
          description: t("The selected items have been exported"),
          status: "success",
          duration: 5000,
          isClosable: true,
        });
      })
      .catch((e) => {
        setState({ executingAction: false });

        // Show error
        toast({
          position: "top",
          description: utils.getErrorMessage(e),
          status: "error",
          duration: 10000,
          isClosable: true,
        });
      });
  };

  const deleteSelectedItems = async () => {
    const ids = getSelectedIds();

    if (ids.length === 0) {
      return;
    }

    const confirmed = await confirmDialog({
      title: t("Delete the selected items"),
      message: t("Are you sure to delete the selected items ({count}) ?", { count: ids.length }),
      confirmLabel: t("Delete"),
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }

    setState({ executingAction: true });

    // Delete items
    modelsUtils
      .deleteModelItems(modelSlug, ids)
      .then(({ data }) => {
        setState({ executingAction: false, needReload: true });

        // Show notification
        toast({
          position: "top",
          description: t("The selected items have been successfully deleted"),
          status: "success",
          duration: 5000,
          isClosable: true,
        });
      })
      .catch((e) => {
        setState({ executingAction: false });

        // Show error
        toast({
          position: "top",
          description: utils.getErrorMessage(e),
          status: "error",
          duration: 10000,
          isClosable: true,
        });
      });
  };

  // Clear the search (the sort and the rows per page are kept)
  const clearSearch = () => {
    if (isolatedMode) {
      setState({ search: "", isolatedModeSearch: "" });
      return;
    }
    const queryParams = queryString.parse(location.search) || {};
    const newQueryParams = {};
    if (queryParams.rows) {
      newQueryParams.rows = queryParams.rows;
    }
    if (queryParams.sort) {
      newQueryParams.sort = queryParams.sort;
    }
    keepFilters(queryParams, newQueryParams);
    navigate({ search: queryString.stringify(newQueryParams) });
  };

  // Segments of the model as toolbar buttons (full page list only)
  const getSegmentButtons = () => {
    if (isEmbedded) {
      return [];
    }
    const dataRoot = modelsUtils.getDataRootPath();
    const segments = cacheHelper.getModelSegments(modelSlug) || [];
    return [
      { code: "all", label: t("All {name}", { name: modelsUtils.getName(modelSlug, "plural") }) },
      ...segments.map((segment) => ({ code: segment.code, label: segment.label })),
    ].map((segment) => ({
      ...segment,
      active: (state.segment || "all") === segment.code,
      // The filters follow from a segment to the other
      onSelect: () => {
        const kept = {};
        keepFilters(queryString.parse(location.search) || {}, kept);
        navigate({ pathname: `${dataRoot}/${modelSlug}/${segment.code}`, search: queryString.stringify(kept) });
      },
    }));
  };

  const _searchAndFilters = () => {
    const filtersCount = parseInt((getFiltersCount().match(/\d+/) || [0])[0]);
    return (
      <ListToolbar
        embedded={isEmbedded}
        segments={getSegmentButtons()}
        search={state.search}
        onSearchChange={(e) => setState({ search: e.target.value })}
        onSearchSubmit={(e) => launchSearch(e)}
        onSearchClear={clearSearch}
        searchPlaceholder={t("Search {name}…", { name: modelsUtils.getName(modelSlug, "plural") })}
        filtersCount={filtersCount}
        onOpenFilters={() => setState({ showFilters: true })}
        onExport={!isEmbedded && state.count > 0 ? exportList : null}
        exporting={!!state.exportingList}
      />
    );
  };

  const _contextualSelectedBlock = () => {
    const nbItemsSelected = getSelectedIds().length;
    const itemName = cacheHelper
      .getModelHumanName(modelSlug, nbItemsSelected > 1 ? "plural" : "singular")
      .toLowerCase();
    return (
      <SelectionBar
        count={nbItemsSelected}
        itemName={itemName}
        actions={getActionsObject()}
        loading={state.loadingActions || state.executingAction}
        onClear={() => handleMasterCheckboxChange()}
      />
    );
  };

  // We use useMemo here because this element is very memory expensive
  const _bodyElement = React.useMemo(() => {
    return (
      <DataTable
        data={state.data}
        loading={state.loadingData}
        modelSlug={modelSlug}
        // customListFields={['email', 'name', 'has_access']}
        initCustomAction={initCustomAction}
        ongoingCustomAction={state.ongoingCustomAction}
        executingAction={state.executingAction}
        activeSegment={state.segment}
        selectable={!isolatedMode}
        isMasterCheckboxChecked={isMasterCheckboxChecked}
        handleMasterCheckboxChange={handleMasterCheckboxChange}
        handleCheckboxChange={handleCheckboxChange}
        getSelectedCount={getSelectedCount}
        search={state.search}
        hasFilters={getFiltersCount() !== ""}
        resetFilters={() => applyFilters(defaultFilters)}
        order={state.order}
        onSort={setSort}
      />
    );
  }, [state.data, state.loadingData, state.count, state.pagination, state.executingAction, state.ongoingCustomAction]);

  const _footerElement = (state.data.length > 0 || state.loadingData) && (
    <ListFooter
      embedded={isEmbedded}
      compact={isolatedMode}
      loading={state.loadingData}
      modelSlug={modelSlug}
      totalItem={state.count}
      pagination={state.pagination}
      setRowsPerPage={setRowsPerPage}
      goToPage={goToPage}
    />
  );

  // Save current state
  React.useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // First time loading only
  React.useEffect(() => {
    isolatedMode ? initIsolated() : init();

    return () => {
      // Save config before leaving
      // To have fast loading when coming back (history back)
      saveState();
    };
  }, []);

  // If we need reload (as callback)
  React.useEffect(() => {
    if (state.needReload === true) {
      getModelData();
    }
  }, [state.needReload]);

  // General data loading. Isolated (dashboard widget): on a change of page, search or order, and of the model or the
  // filters in the dashboard builder
  React.useEffect(() => {
    if (isolatedMode && state.loadingData === false) {
      initIsolated();
    }
  }, [state.page, state.isolatedModeSearch, state.order, modelSlug, baseFilter]);
  // List page: on a change of the url (page, sort, search, filters, segment)
  React.useEffect(() => {
    if (!isolatedMode && state.loadingData === false) {
      init();
    }
  }, [location]);

  // We checking checkboxes
  React.useEffect(() => {
    if (getSelectedIds().length > 0) {
      getAvailableActions();
    }
  }, [state.data]);

  return (
    <>
      <ListLayout
        embedded={isEmbedded && !isolatedMode}
        toolbar={
          !isolatedMode && (
            <>
              {_searchAndFilters()}
              <FilterChips modelSlug={modelSlug} filters={state.appliedFiltersData} onChange={applyFilters} />
            </>
          )
        }
        footer={_footerElement}
        overlay={_contextualSelectedBlock()}
      >
        {_bodyElement}
      </ListLayout>
      {state.showFilters && (
        <FiltersModal
          modelSlug={modelSlug}
          // data={state.filtersData}
          data={state.appliedFiltersData}
          // updateParent={updateParent}
          applyFn={applyFilters}
          closeFn={() => setState({ showFilters: false })}
        />
      )}
      {state.showActionForm && (
        <NeedFieldsModal
          data={state.actionFormConfig}
          // requestCode={state.ongoingActionRequestCode}
          requestFn={execCustomAction}
          closeFn={closeActionForm}
        />
      )}
      {state.showRequestErrorModal && (
        <RequestErrorModal
          error={state.error}
          isUnreachable={state.isBackendUnreachable}
          closeFn={() => setState({ showRequestErrorModal: false })}
        />
      )}
    </>
  );
};

export default DataList;
