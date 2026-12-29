import { Avatar } from "@/ui";
import { t, tx } from "@/i18n";

import { FormRow } from "../modals/Modal";
import { SettingsPage, SettingsSection } from "./SettingsLayout";
import { useShell } from "../shell/useShell";

const databaseNames = {
  mongodb: "MongoDB",
  postgresql: "PostgreSQL",
  postgres: "PostgreSQL",
  mysql: "MySQL",
  mariadb: "MariaDB",
  sqlite: "SQLite",
  mssql: "SQL Server",
};

const ReadOnlyValue = ({ children }) => (
  <div className="flex h-8 items-center rounded border border-solid border-border bg-sidebar px-2.5 font-mono text-xs text-secondary">
    {children}
  </div>
);

// Settings › General: name and logo of the admin panel, read only. They are the `name` and `logo` options of
// the server, like the rest of what the admin panel shows: nothing is configured here.
const GeneralSettings = () => {
  const shell = useShell();
  const app = shell.app;

  return (
    <SettingsPage
      title={t("General")}
      description={tx(
        "Name and logo of this admin panel, visible by all its users. They are the {name} and {logo} options of your server: change them in your code and deploy, they are the same in every environment.",
        { name: <code>name</code>, logo: <code>logo</code> }
      )}
    >
      <SettingsSection
        aside
        title={t("Name")}
        description={t("Shown in the sidebar, the login page and the browser tab.")}
      >
        <FormRow>
          <ReadOnlyValue>{app.name}</ReadOnlyValue>
        </FormRow>
      </SettingsSection>
      <SettingsSection aside title={t("Logo")} description={t("Shown next to the name.")}>
        <div className="flex items-center gap-3">
          <Avatar name={app.name} src={app.thumbnail || undefined} shape="square" size="md" tone="primary" />
          {!app.thumbnail && (
            <span className="text-sm text-subtle">{t("No logo: the first letter of the name is shown.")}</span>
          )}
        </div>
      </SettingsSection>
      <SettingsSection
        aside
        title={t("Installation")}
        description={t("Everything is stored in your own database. Nothing leaves your server.")}
      >
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <FormRow label={t("Database")}>
            <ReadOnlyValue>{databaseNames[app.database] || app.database || "—"}</ReadOnlyValue>
          </FormRow>
          <FormRow label={t("Package")}>
            <ReadOnlyValue>{app.package ? `${app.package.name} ${app.package.version}` : "—"}</ReadOnlyValue>
          </FormRow>
        </div>
      </SettingsSection>
    </SettingsPage>
  );
};

export default GeneralSettings;
