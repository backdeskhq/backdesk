import { Navigate, Route, Routes } from "react-router";

import ModelListPage from "./ModelListPage";
import DataItem from "./DataItem";
import cacheHelper from "../helpers/cache";

import { Database } from "lucide-react";
import { Page, PageHeader } from "../layout/PageHeader";
import { EmptyState } from "../layout/EmptyState";
import { t } from "@/i18n";

// The models list and their segments are in the app shell sidebar (src/shell/Sidebar.jsx)
const DataRoutes = ({ currentUser }) => {
  const dataRoot = "/data";

  // Get UI permissions
  const uiConfig = cacheHelper.get("perm_ui");

  const isModelVisible = (section) => {
    return uiConfig.visible_models.includes("*") || uiConfig.visible_models.includes(section);
  };

  // Models list
  const models = cacheHelper.get("models").filter((model) => isModelVisible(model.slug));

  // Default model to go to
  const defaultModel = models && models[0] ? models[0].slug : "";

  if (!models.length) {
    // No visible model: explain why instead of an empty page
    return (
      <Page>
        <PageHeader crumbs={[{ label: t("Data") }]} />
        <EmptyState
          icon={Database}
          title={t("No model available")}
          description={t(
            "No model is declared yet, or your role does not give access to any of them. Check the models passed to the package, or ask an admin to give your role access."
          )}
        />
      </Page>
    );
  }

  return (
    <Routes>
      <Route path=":model/:segment" element={<ModelListPage />} />
      <Route path=":model/:segment/item/:item_id/:section/:subsection?" element={<DataItem currentUser={currentUser} />} />
      <Route path="*" element={<Navigate to={`${dataRoot}/${defaultModel}/all`} replace />} />
    </Routes>
  );
};

export default DataRoutes;
