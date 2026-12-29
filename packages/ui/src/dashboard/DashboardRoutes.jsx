import React from "react";
import { Navigate, Route, Routes } from "react-router";
import { LayoutDashboard } from "lucide-react";

import DashboardPage from "./DashboardPage";
import cacheHelper from "../helpers/cache";
import { Page, PageHeader } from "../layout/PageHeader";
import { EmptyState } from "../layout/EmptyState";
import { DashboardBody } from "./DashboardBody";
import { useShell, orderDashboards } from "../shell/useShell";
import { t } from "@/i18n";

// Hooks
import { useDocumentTitle } from "../hooks/useDocumentTitle";

// Dashboards are not built here: they are the `dashboards` option of the server. The list is loaded by the
// app shell (src/shell).
const DashboardRoutes = () => {
  const [, setDocTitle] = useDocumentTitle();
  const shell = useShell();

  const app = cacheHelper.get("app");
  const isAdmin = cacheHelper.isAdmin();

  React.useEffect(() => {
    // Set document title
    setDocTitle(t("{app} › Dashboard", { app: app.name }));
  }, []);

  if (!shell.dashboardsLoaded || shell.dashboards.length === 0) {
    return (
      <Page>
        <PageHeader crumbs={[{ label: t("Dashboards") }]} />
        <DashboardBody>
          {shell.dashboardsLoaded && (
            <EmptyState
              className="w-full"
              icon={LayoutDashboard}
              title={t("No dashboard yet")}
              description={
                isAdmin
                  ? t(
                      "Dashboards are declared in the code of your server, in the “dashboards” option: charts and lists on your models, the same in every environment."
                    )
                  : t("No dashboard has been declared for this admin panel yet.")
              }
            />
          )}
        </DashboardBody>
      </Page>
    );
  }

  const dashboards = orderDashboards(shell.dashboards);

  return (
    <Routes>
      <Route path=":dashslug" element={<DashboardPage />} />
      <Route path="*" element={<Navigate to={`/dashboard/${dashboards[0].slug}`} replace />} />
    </Routes>
  );
};

export default DashboardRoutes;
