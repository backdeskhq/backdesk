import React from "react";
import { useNavigate, useNavigationType, useParams } from "react-router";
import _ from "lodash";

import { Check, FileQuestion, Loader2, Pencil, Shuffle, TriangleAlert } from "lucide-react";
import { Button, useToast } from "@/ui";
import { t } from "@/i18n";

import utils from "../helpers/utils";
import confirmDialog from "../helpers/confirm";
import modelsUtils from "../helpers/models";
import cacheHelper from "../helpers/cache";
import NeedFieldsModal from "../modals/NeedFieldsModal";
import Grid from "../dashboard/Grid";
import DataList from "./DataList";
import ThreadPanel from "../collab/ThreadPanel";
import { PageHeader } from "../layout/PageHeader";
import { EmptyState } from "../layout/EmptyState";
import {
  ItemPage,
  ItemBody,
  ItemColumns,
  ActivityToggle,
  useActivityPanel,
  ItemTitle,
  ItemTabs,
  ItemSection,
  ItemActionsMenu,
  RelationsNav,
  RelationsLayout,
  RelationsCard,
  OverviewArea,
  ItemSkeleton,
} from "./ItemPage";
import { getItemTitle } from "./itemTitle";
import ItemActivity from "./ItemActivity";

// Subsection
import ItemFields from "./ItemFields";

const DataItem = (props) => {
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const params = useParams();
  const toast = useToast();
  const currentModel = params.model;
  const itemId = params.item_id;
  const currentSegment = params.segment;

  // Get current model data
  const modelRelationships = cacheHelper.getModelRelationships(currentModel);
  const currentModelUI = cacheHelper.getModelUI(currentModel);

  // Database ref attribute
  const modelIdField = modelsUtils.getModelIdField(currentModel);
  const modelSetting = cacheHelper.getModelConfig(currentModel);
  const modelInlineActions = _.keyBy(modelSetting.actions || [], "code");

  // Get UI permissions
  const ui = cacheHelper.get("perm_ui");
  const app = cacheHelper.get("app");

  // Item section & subsection ("collaboration": the activity, a column on large screens and a tab on smaller ones)
  const itemSection = params.section;
  const itemSubsection = params.subsection || "";

  const resetFields = {
    loading: true,
    saving: false,
    startEdition: false,
    changeFieldsList: [],
    actions: [],
    loadingAction: true,
    executingAction: false,
    ongoingActionCode: "",
    showActionForm: false,
  };

  // Activity of the item (comments, history), if the collaboration section is visible for the user
  const canCollaborate = !!ui && (ui.visible_sections.includes("*") || ui.visible_sections.includes("collaboration"));
  const activityPanel = useActivityPanel(params.section === "collaboration");

  const [state, _setState] = React.useState({
    ...resetFields,

    action_to_do: "init", // action to do by the useEffect

    section: itemSection,
    subsection: itemSubsection,
  });

  const setState = (data) => {
    _setState((prev) => ({ ...prev, ...data }));
  };

  React.useEffect(() => {
    if (state.action_to_do === "init" || state.action_to_do === "init_item_change") {
      init();
    } else if (state.action_to_do === "need_reload_data") {
      fetchData();
    } else if (state.action_to_do.startsWith("update_url")) {
      const baseItemUrl = modelsUtils.getModelItemPath(currentModel, itemId, false, currentSegment);
      const newUrl = `${baseItemUrl}/${state.section}${state.subsection ? `/${state.subsection}` : ""}`;
      navigate(newUrl);
    } else if (state.action_to_do === "fetch_actions") {
      getAvailableActions();
    }
  }, [state.action_to_do]);

  // If the model and item it changed
  const didMount = React.useRef(false);
  React.useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    // Item section & subsection
    const itemSection = params.section;
    const itemSubsection = params.subsection || "";

    setState({
      ...resetFields,
      section: itemSection,
      subsection: itemSubsection,
      action_to_do: "init_item_change",
    });
  }, [currentModel, itemId]);

  const init = () => {
    // Update document title
    const modelName = utils.capitalizeFirstLetter(modelsUtils.getName(currentModel, "plural"));
    document.title = `${app.name} › ${t("Data")} › ${modelName}`;

    // Go fetch the data
    fetchData();
  };

  const changeSection = (sectionCode, subSectionCode = "" /*, subSectionModel = ''*/) => {
    setState({
      section: sectionCode,
      subsection: subSectionCode,
      startEdition: false,
      action_to_do: `update_url_${Date.now()}`,
    });
  };

  const isModelVisible = (section) => {
    return ui.visible_models.includes("*") || ui.visible_models.includes(section);
  };

  const getModelListPath = () => {
    return `${modelsUtils.getDataRootPath()}/${currentModel}/${currentSegment}`;
  };

  const fetchData = () => {
    // Fetch data
    modelsUtils
      .getModelItemData(currentModel, itemId)
      .then(({ data }) => {
        // Only keep authorized models for the user
        const authorizedLinkedModels = modelRelationships.filter((lm) => isModelVisible(lm.model_slug));

        setState({
          loading: false,
          itemData: data,
          linkedModels: authorizedLinkedModels,
          action_to_do: "fetch_actions",
        });
      })
      .catch((e) => {
        // The item does not exist: 404, or 403 without body (answer of the Mongoose and Sequelize connectors)
        // Other errors (network, permissions, database) are displayed as is
        const response = e && e.response;
        const isNotFound =
          !!response &&
          (response.status === 404 ||
            (response.status === 403 && !(response.data && (response.data.message || response.data.code))));
        setState({
          loading: false,
          notFound: isNotFound,
          loadingError: isNotFound ? "" : utils.getErrorMessage(e),
        });
      });
  };

  const getAvailableActions = () => {
    modelsUtils
      .getModelActions(currentModel, itemId, "item")
      .then(({ list }) => {
        // Merge the UI config about actions if exists
        const actions = list.map((action) => {
          return modelInlineActions[action.code] ? { ...action, ...modelInlineActions[action.code] } : action;
        });
        setState({
          loadingAction: false,
          actions,
        });
      })
      .catch(() => {
        // Do not leave the actions button loading forever
        setState({ loadingAction: false, actions: [] });
      });
  };

  const toggleEdition = (event, afterSave = false) => {
    const startEdition = !state.startEdition;

    // Just toggle if it is after save
    // as itemDataCopy is sync with the old state
    // and will be up to date if the use toggle again ;)
    if (afterSave) {
      setState({ startEdition: false });
      return;
    }

    if (startEdition) {
      setState({
        startEdition: true,
        itemDataCopy: { ...state.itemData },
      });
    } else {
      setState({
        startEdition: false,
        itemData: { ...state.itemDataCopy },
      });
    }
  };

  const isSaveBtnDisabled = () => {
    return _.isEqual(state.itemDataCopy, state.itemData);
  };

  const handleChangeGeneric = (field, data) => {
    if (!state.changeFieldsList.includes(field)) {
      state.changeFieldsList.push(field);
    }

    setState({
      itemData: {
        ...state.itemData,
        [field]: data,
      },
    });
  };

  const displayError = (e) => {
    let html = utils.getErrorMessage(e);
    if (e.response && e.response.data && e.response.data.error_details) {
      const errorsList = e.response.data.error_details;
      html = (
        <ul>
          {errorsList.map((error, k) => {
            if (error.field && error.message) {
              return (
                <li key={k}>
                  <strong>{error.field}</strong>: {error.message}
                </li>
              );
            } else {
              return <li key={k}>{error.message}</li>;
            }
          })}
        </ul>
      );
    }

    // Show error notification
    toast({
      position: "top",
      description: html,
      status: "error",
      duration: 15000,
      isClosable: true,
    });
  };

  const save = (event) => {
    event.preventDefault();
    event.stopPropagation();

    setState({ saving: true });

    // Fields to check
    const fieldsToCheck = state.changeFieldsList;

    // Clean data to save
    const params = {};
    fieldsToCheck.map((field) => {
      if (typeof state.itemData[field] !== "undefined") {
        // If this is a ref param, just send the proper id
        if (state.itemData[field] && state.itemData[field].type === "ref") {
          params[field] = state.itemData[field].id;
        } else {
          params[field] = state.itemData[field];
        }
      }
    });

    // Update entry
    modelsUtils
      .updateModelEntry(currentModel, itemId, params)
      .then(() => {
        setState({
          saving: false,
          changeFieldsList: [],
          loadingAction: true,
        });

        // Reload available actions
        getAvailableActions();

        // Important afterSave=true
        toggleEdition(null, true);

        // Show notification
        toast({
          position: "top",
          description: t("The item has been successfully updated"),
          status: "success",
          duration: 5000,
          isClosable: true,
        });
      })
      .catch((e) => {
        setState({ saving: false });
        // Show error notif
        displayError(e);
      });
  };

  const deleteItem = async () => {
    const confirmed = await confirmDialog({
      title: t("Delete the item"),
      message: t("Are you sure to delete this item ?"),
      confirmLabel: t("Delete"),
      isDanger: true,
    });
    if (!confirmed) {
      return;
    }

    // Update state
    setState({ executingAction: true });

    // Item id
    const ids = [state.itemData[modelIdField]];

    // Delete the item
    modelsUtils
      .deleteModelItems(currentModel, ids)
      .then(({ data }) => {
        // Go back
        // todo go back to appropriate view => when element just have been created, it redirect to the creation page... not so cool
        // When the item has been opened directly (new tab, shared link), there is no previous page: go to the model list
        if (navigationType === "PUSH") {
          window.history.back();
        } else {
          navigate(getModelListPath());
        }

        // Show notification
        toast({
          position: "top",
          description: t("The item has been successfully deleted"),
          status: "success",
          duration: 5000,
          isClosable: true,
        });
      })
      .catch((e) => {
        // Update state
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

  const prepareAjaxRequest = async (code, actionLabel) => {
    if (state.executingAction) {
      return;
    }

    if (code === "delete") {
      deleteItem();
    } else if (
      await confirmDialog({
        title: actionLabel,
        message: t("Are you sure you want to \"{action}\" ?", { action: actionLabel }),
      })
    ) {
      initCustomAction(code);
    }
  };

  const initCustomAction = (code) => {
    if (state.ongoingActionCode) {
      return;
    }

    // Save custom actions params
    setState({
      ongoingActionCode: code,
    });
  };

  React.useEffect(() => {
    if (state.ongoingActionCode) {
      makeAjaxRequest();
    }
  }, [state.ongoingActionCode]);

  const makeAjaxRequest = (data = {}) => {
    if (state.executingAction) {
      return;
    }

    // Update state
    setState({
      executingAction: true,
      showActionForm: false,
    });

    // Item id
    const ids = [state.itemData[modelIdField]];
    const code = state.ongoingActionCode;

    // Execute the action
    modelsUtils
      .executeAction(currentModel, code, ids, data)
      .then((response) => {
        // Finalize state
        setState({
          executingAction: false,
          loading: response.needReload,
          ongoingActionCode: "",
          action_to_do: response.needReload ? "need_reload_data" : "",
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

  const getActionsObject = () => {
    return state.actions.map((action) => ({
      label: action.label,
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
        ongoingActionCode: "",
        showActionForm: false,
      });
    }
  };

  const crumbs = (title) => [
    { label: t("Data") },
    { label: cacheHelper.getModelHumanName(currentModel), to: getModelListPath() },
    { label: title },
  ];

  // On large screens the activity is the right column: its section shows the details
  // A section the page does not know (a mistyped or outdated link) shows the details, not an empty page
  const displayedSection = () => {
    if (state.section === "collaboration" && (activityPanel.isWide || !canCollaborate)) {
      return "details";
    }
    return ["overview", "details", "relationships", "collaboration"].includes(state.section) ? state.section : "details";
  };

  const _headerButtons = () => {
    const section = displayedSection();
    const notEditing = state.startEdition === false;
    const isDetails = section === "details";
    const showEditButton = notEditing && currentModelUI && currentModelUI.can_update.length > 0 && isDetails;
    const showActionButton = notEditing && ["overview", "details"].includes(section);
    const showEditionButtons = state.startEdition && isDetails;
    const showActivityToggle = canCollaborate && activityPanel.isWide;

    return (
      <>
        {showActionButton && (
          <ItemActionsMenu actions={getActionsObject()} loading={state.loadingAction || state.executingAction} />
        )}
        {showEditButton && (
          <Button variant="primary" onClick={toggleEdition}>
            <Pencil aria-hidden="true" />
            {t("Edit")}
          </Button>
        )}
        {showEditionButtons && <Button onClick={toggleEdition}>{t("Cancel")}</Button>}
        {showEditionButtons && (
          <Button variant="primary" disabled={state.saving || isSaveBtnDisabled()} onClick={save}>
            {state.saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
            {t("Save")}
          </Button>
        )}
        {showActivityToggle && <ActivityToggle active={activityPanel.columnVisible} onClick={activityPanel.toggle} />}
      </>
    );
  };

  const _tabs = () => {
    const firstRelation = state.linkedModels.length > 0 ? state.linkedModels[0].slug : "";
    const overviewTab = { value: "overview", label: t("Overview") };
    const detailsTab = { value: "details", label: t("Details") };
    const tabs = [
      ...(modelSetting.have_overview === true ? [overviewTab, detailsTab] : [detailsTab, overviewTab]),
      { value: "relationships", label: t("Relations"), count: state.linkedModels.length },
      ...(canCollaborate && !activityPanel.isWide ? [{ value: "collaboration", label: t("Activity") }] : []),
    ];

    return (
      <ItemTabs
        tabs={tabs}
        value={displayedSection()}
        onChange={(section) => changeSection(section, section === "relationships" ? firstRelation : "")}
      />
    );
  };

  const _overviewBlock = () => {
    return (
      <OverviewArea>
        <Grid
          targetType="model_overview"
          targetId={currentModel}
          model={currentModel}
          // The charts of the overview are about this record
          recordId={itemId}
          itemData={state.itemData}
        />
      </OverviewArea>
    );
  };

  const _detailsBlock = () => {
    return (
      <ItemSection narrow>
        <ItemFields
          modelSlug={currentModel}
          itemId={itemId}
          itemData={state.itemData}
          startEdition={state.startEdition}
          handleChangeGeneric={handleChangeGeneric}
          toggleEdition={toggleEdition}
        />
      </ItemSection>
    );
  };

  const _relationshipsBlock = () => {
    if (state.linkedModels.length === 0) {
      return (
        <EmptyState
          icon={Shuffle}
          title={t("No relation")}
          description={t("No other model references the {name}s.", { name: modelsUtils.getName(currentModel) })}
        />
      );
    }

    const linkedModel = state.linkedModels.find((lm) => lm.slug === state.subsection) || state.linkedModels[0];
    const baseFilter = {
      operator: "and",
      list: [
        {
          field: linkedModel.ref_field,
          operator: "is",
          value: itemId,
        },
      ],
    };

    return (
      <ItemSection>
        <RelationsLayout>
          {state.linkedModels.length > 1 && (
            <RelationsNav
              items={state.linkedModels.map((lm) => ({
                value: lm.slug,
                label: cacheHelper.getModelHumanName(lm.model_slug),
                hint: lm.ref_field,
              }))}
              value={linkedModel.slug}
              onChange={(slug) => changeSection("relationships", slug)}
            />
          )}
          <RelationsCard>
            <DataList
              key={linkedModel.slug}
              modelSlug={linkedModel.model_slug}
              baseFilter={baseFilter}
            />
          </RelationsCard>
        </RelationsLayout>
      </ItemSection>
    );
  };

  if (state.loading) {
    return (
      <ItemPage>
        <PageHeader crumbs={crumbs("…")} />
        <ItemBody>
          <ItemSkeleton />
        </ItemBody>
      </ItemPage>
    );
  } else if (state.notFound || state.loadingError) {
    return (
      <ItemPage>
        <PageHeader crumbs={crumbs(state.notFound ? t("Not found") : t("Error"))} />
        <EmptyState
          icon={state.notFound ? FileQuestion : TriangleAlert}
          title={state.notFound ? t("This item does not exist") : t("The item could not be loaded")}
          description={state.notFound ? t("It may have been deleted, or the link is wrong.") : state.loadingError}
        >
          <Button onClick={() => navigate(getModelListPath())}>{t("Back to the list")}</Button>
        </EmptyState>
      </ItemPage>
    );
  }

  const title = getItemTitle(currentModel, itemId, state.itemData);

  return (
    <>
      <ItemPage>
        <PageHeader crumbs={crumbs(title || itemId)}>{_headerButtons()}</PageHeader>
        <ItemColumns>
          <ItemBody>
            <ItemTitle
              title={title}
              id={state.itemData ? state.itemData[modelIdField] : itemId}
              fallbackName={utils.capitalizeFirstLetter(modelsUtils.getName(currentModel))}
            />
            {_tabs()}

            {displayedSection() === "overview" && _overviewBlock()}
            {displayedSection() === "details" && _detailsBlock()}
            {displayedSection() === "relationships" && _relationshipsBlock()}
            {displayedSection() === "collaboration" && (
              <ItemActivity modelSlug={currentModel} itemId={itemId} currentUser={props.currentUser} variant="inline" />
            )}
          </ItemBody>
          {canCollaborate && activityPanel.columnVisible && (
            <ItemActivity
              modelSlug={currentModel}
              itemId={itemId}
              currentUser={props.currentUser}
              onClose={activityPanel.close}
            />
          )}
        </ItemColumns>

        {/* Action fields modal */}
        {state.showActionForm && (
          <NeedFieldsModal data={state.actionFormConfig} requestFn={makeAjaxRequest} closeFn={closeActionForm} />
        )}
      </ItemPage>
      <ThreadPanel currentUser={props.currentUser} />
    </>
  );
};

export default DataItem;
