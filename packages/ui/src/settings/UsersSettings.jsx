import React from "react";
import { Avatar, Badge, StatusDot, toast, userDisplayName } from "@/ui";
import { t, tx } from "@/i18n";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import utils from "../helpers/utils";
import { SettingsCell, SettingsPage, SettingsRow, SettingsSkeleton, SettingsTable } from "./SettingsLayout";

// Users are not managed here: they come from the `users` option of the server (managed_by "config"),
// or from the login of the host application (managed_by "auth"). This page only shows who has access.

// A user of the `users` option without password nor usable email code cannot sign in
const statusOf = (user) => {
  if (!user.is_active) {
    return { label: t("Cannot sign in"), tone: "danger" };
  }
  return { label: t("Active"), tone: "success" };
};

const roleLabelOf = (user) => {
  if (user.role === "admin") {
    return t("Admin");
  }
  return user.role_name || t("Member");
};

// How a user of the `users` option signs in
const methodsLabelOf = (user) => {
  const methods = user.methods || {};
  const labels = [];
  if (methods.password) {
    labels.push(t("Password"));
  }
  if (methods.email_code) {
    labels.push(t("Email code"));
  }
  if (methods.sso) {
    labels.push("SSO");
  }
  return labels.length ? labels.join(" · ") : "—";
};

// Settings › Users
const UsersSettings = () => {
  const app = cacheHelper.get("app");
  const currentUser = cacheHelper.get("user");
  // { users, count, managed_by }
  const [data, setData] = React.useState(null);

  React.useEffect(() => {
    api
      .get("/app/users")
      .then(setData)
      .catch((e) => toast.error(utils.getErrorMessage(e)));
  }, []);

  const fromConfig = !data || data.managed_by === "config";

  const columns = [{ label: t("Name") }, { label: t("Role") }];
  if (fromConfig) {
    columns.push({ label: t("Sign-in") });
  }
  columns.push({ label: t("Status") });

  return (
    <SettingsPage
      title={t("Users")}
      description={
        fromConfig
          ? tx(
              "People who can open {app}. The list is the {option} option of your server: change it in your code and deploy, it is the same in every environment.",
              { app: app.name, option: <code>users</code> }
            )
          : t(
              "People who can open {app}. They sign in through your application, which also gives them their role. They appear here the first time they come.",
              { app: app.name }
            )
      }
    >
      {!data ? (
        <SettingsSkeleton />
      ) : (
        <>
          <SettingsTable columns={columns}>
            {data.users.map((user) => {
              const status = statusOf(user);
              return (
                <SettingsRow key={user._id}>
                  <SettingsCell>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={userDisplayName(user)} src={user.thumbnail || undefined} size="md" tone="soft" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                          <span className="truncate">{userDisplayName(user)}</span>
                          {user._id === currentUser._id && <Badge>{t("You")}</Badge>}
                        </div>
                        <div className="truncate text-xs text-muted">{user.email}</div>
                      </div>
                    </div>
                  </SettingsCell>
                  <SettingsCell className="text-secondary">{roleLabelOf(user)}</SettingsCell>
                  {fromConfig && <SettingsCell className="text-secondary">{methodsLabelOf(user)}</SettingsCell>}
                  <SettingsCell>
                    <StatusDot tone={status.tone}>{status.label}</StatusDot>
                  </SettingsCell>
                </SettingsRow>
              );
            })}
          </SettingsTable>
        </>
      )}
    </SettingsPage>
  );
};

export default UsersSettings;
