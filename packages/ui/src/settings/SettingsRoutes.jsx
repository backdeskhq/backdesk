import React from "react";
import { Navigate, Route, Routes } from "react-router";
import { t } from "@/i18n";

import GeneralSettings from "./GeneralSettings";
import UsersSettings from "./UsersSettings";
import RolesSettings from "./RolesSettings";
import AgentsSettings from "./AgentsSettings";
import LicenseSettings from "./LicenseSettings";
import cacheHelper from "../helpers/cache";
import { settingsPages } from "../shell/Sidebar";

// The navigation between these pages is in the app shell sidebar (src/shell/Sidebar.jsx)
const components = {
  general: GeneralSettings,
  users: UsersSettings,
  roles: RolesSettings,
  agents: AgentsSettings,
  license: LicenseSettings,
};

const SettingsRoutes = () => {
  const ui = cacheHelper.get("perm_ui");
  const app = cacheHelper.get("app");

  React.useEffect(() => {
    document.title = `${app.name} › ${t("Settings")}`;
  }, []);

  const isSectionVisible = (section) =>
    ui.visible_settings_sections.includes("*") || ui.visible_settings_sections.includes(section);
  const visiblePages = settingsPages.filter((page) => isSectionVisible(page.value));

  return (
    <Routes>
      {visiblePages.map((page) => {
        const Component = components[page.value];
        return <Route key={page.value} path={page.value} element={<Component />} />;
      })}
      <Route
        path="*"
        element={<Navigate to={visiblePages.length ? `/settings/${visiblePages[0].value}` : "/"} replace />}
      />
    </Routes>
  );
};

export default SettingsRoutes;
