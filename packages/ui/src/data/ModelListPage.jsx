import React from "react";
import { useLocation, useNavigationType, useParams } from "react-router";

import utils from "../helpers/utils";
import modelsUtils from "../helpers/models";
import cacheHelper from "../helpers/cache";
import DataList from "./DataList";
import NewItemModal from "../modals/NewItemModal";

import { Plus } from "lucide-react";
import { Button } from "@/ui";
import { Page, PageHeader } from "../layout/PageHeader";
import { appHref } from "../helpers/runtime";
import { t } from "@/i18n";

// List page of a model: header (creation) and its list
const ModelListPage = () => {
  const { model: modelSlug, segment } = useParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const app = cacheHelper.get("app");
  const isValidModel = cacheHelper.get("models").some((m) => m.slug === modelSlug);

  // Model whose list is shown: a short loading is shown on a model change
  const [readyModel, setReadyModel] = React.useState(null);
  const [modal, setModal] = React.useState(null); // "new"

  // Layout effect: the loading state is applied before the browser paints the new model
  React.useLayoutEffect(() => {
    if (!isValidModel) {
      window.location.href = appHref(modelsUtils.getDataRootPath());
      return undefined;
    }
    // No fake loading on a history back: the list in memory is displayed at once (see DataList)
    if (navigationType === "POP" && cacheHelper.get(`state_copy_${modelSlug}`)) {
      setReadyModel(modelSlug);
      return undefined;
    }
    const timer = setTimeout(() => setReadyModel(modelSlug), 250);
    return () => clearTimeout(timer);
  }, [modelSlug]);

  React.useEffect(() => {
    const modelName = utils.capitalizeFirstLetter(modelsUtils.getName(modelSlug, "plural"));
    document.title = `${app.name} › ${t("Data")} › ${modelName}`;
  }, [modelSlug, location.search, segment]);

  if (!isValidModel) {
    return null;
  }

  const crumbs = [{ label: t("Data") }, { label: cacheHelper.getModelHumanName(modelSlug) }];

  if (readyModel !== modelSlug) {
    return (
      <Page>
        <PageHeader crumbs={crumbs} />
      </Page>
    );
  }

  const modelUI = cacheHelper.getModelUI(modelSlug);
  const singularName = cacheHelper.getModelHumanName(modelSlug, "singular").toLowerCase();

  return (
    <Page>
      <PageHeader crumbs={crumbs}>
        {/* Creation button */}
        {modelUI.can_create === true && (
          <Button variant="primary" onClick={() => setModal("new")}>
            <Plus /> {t("New {name}", { name: singularName })}
          </Button>
        )}
      </PageHeader>
      <DataList modelSlug={modelSlug} />
      {modal === "new" && <NewItemModal model={modelSlug} closeFn={() => setModal(null)} />}
    </Page>
  );
};

export default ModelListPage;
