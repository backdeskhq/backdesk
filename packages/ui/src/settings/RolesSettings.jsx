import React from "react";
import _ from "lodash";
import { Check, Minus, ShieldCheck } from "lucide-react";
import { Avatar, Tooltip, toast, userDisplayName } from "@/ui";
import { msg, t, tx } from "@/i18n";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import utils from "../helpers/utils";
import { EmptyState } from "../layout/EmptyState";
import UpgradeNotice from "../license/UpgradeNotice";
import { isFeatureEnabled } from "../license/upgrade";
import { useShell } from "../shell/useShell";
import { SettingsCell, SettingsPage, SettingsRow, SettingsSkeleton, SettingsTable } from "./SettingsLayout";

// Custom roles are not edited here: they are the `roles` option of the server. This page shows what
// each of them allows, and who has it.

// Members of a role, as overlapping avatars
const MembersStack = ({ members }) => {
  if (!members || members.length === 0) {
    return <span className="text-disabled">—</span>;
  }
  const shown = members.slice(0, 5);
  return (
    <div className="flex items-center">
      {shown.map((member) => {
        return (
          <Tooltip key={member._id} label={userDisplayName(member)}>
            <span className="-ms-1.5 rounded-full ring-2 ring-background first:ms-0">
              <Avatar name={userDisplayName(member)} src={member.thumbnail} size="sm" tone="soft" />
            </span>
          </Tooltip>
        );
      })}
      {members.length > shown.length && (
        <span className="ms-1.5 text-xs text-muted">+{members.length - shown.length}</span>
      )}
    </div>
  );
};

const SECTION_LABELS = { data: msg("Data"), dashboard: msg("Dashboards"), collaboration: msg("Collaboration") };

// A yes / no permission
const Flag = ({ value }) =>
  value ? (
    <Check className="size-4 text-success" aria-label={t("Yes")} />
  ) : (
    <Minus className="size-4 text-disabled" aria-label={t("No")} />
  );

// A permission that is everything ("*"), a list (fields, actions, segments) or nothing
const Scope = ({ list }) => {
  if (!list || list.length === 0) {
    return <Flag value={false} />;
  }
  if (list.includes("*")) {
    return <Flag value />;
  }
  return <span className="text-xs text-secondary">{list.join(", ")}</span>;
};

// Which dashboards a role sees: all of them or none by default, with exceptions per slug
const dashboardsSummary = (role) => {
  const hiddenByDefault = role.dashboard_default === "none";
  const exceptions = Object.keys(role.dashboards || {}).filter(
    (slug) => (role.dashboards[slug] === "none") !== hiddenByDefault
  );
  if (exceptions.length === 0) {
    return hiddenByDefault ? t("Dashboards: none") : t("Dashboards: all");
  }
  const list = exceptions.join(", ");
  return hiddenByDefault ? t("Dashboards: none, except {list}", { list }) : t("Dashboards: all, without {list}", { list });
};

const RoleCard = ({ role, modelNames }) => (
  <section className="mb-6 rounded-lg border border-solid border-border">
    <div className="flex flex-wrap items-center gap-3 border-0 border-b border-solid border-border px-4 py-3">
      <div className="min-w-[160px] flex-1">
        <h2 className="m-0 text-sm font-semibold text-foreground">{role.name}</h2>
        <div className="mt-0.5 text-xs text-muted">
          <code>{role.key}</code> ·{" "}
          {role.sections.map((section) => (SECTION_LABELS[section] ? t(SECTION_LABELS[section]) : section)).join(", ") ||
            t("No section")}
          {role.sections.includes("dashboard") && ` · ${dashboardsSummary(role)}`}
        </div>
      </div>
      <MembersStack members={role.members} />
    </div>
    {role.models.length === 0 ? (
      <p className="m-0 px-4 py-3 text-sm text-subtle">{t("This role gives access to no model.")}</p>
    ) : (
      <div className="px-1">
        <SettingsTable
          columns={[
            { label: t("Model") },
            { label: t("Create") },
            { label: t("Update") },
            { label: t("Delete") },
            { label: t("Actions") },
            { label: t("Segments") },
          ]}
        >
          {role.models.map((model) => (
            <SettingsRow key={model.slug}>
              <SettingsCell className="font-medium text-foreground">{modelNames[model.slug] || model.slug}</SettingsCell>
              <SettingsCell>
                <Flag value={model.can_create} />
              </SettingsCell>
              <SettingsCell>
                <Scope list={model.can_update} />
              </SettingsCell>
              <SettingsCell>
                <Flag value={model.can_delete} />
              </SettingsCell>
              <SettingsCell>
                <Scope list={model.can_use_actions} />
              </SettingsCell>
              <SettingsCell>
                <Scope list={model.can_use_segments} />
              </SettingsCell>
            </SettingsRow>
          ))}
        </SettingsTable>
      </div>
    )}
  </section>
);

// Settings › Roles: the custom roles of the `roles` option (Pro feature)
const RolesSettings = () => {
  const shell = useShell();
  const enabled = isFeatureEnabled(shell.license, "roles");
  const [roles, setRoles] = React.useState(null);

  const modelNames = React.useMemo(() => {
    const names = {};
    (cacheHelper.get("models") || []).forEach((model) => {
      names[model.slug] = model.plural_name || model.slug;
    });
    return names;
  }, []);

  React.useEffect(() => {
    api
      .get("/app/roles")
      .then(({ roles: list }) => {
        setRoles(
          list.map((role) => ({
            ...role,
            members: _.sortBy(role.members || [], (m) => (m.firstname || "") + m.email),
          }))
        );
      })
      .catch((e) => toast.error(utils.getErrorMessage(e)));
  }, []);

  return (
    <SettingsPage
      title={t("Roles")}
      description={tx(
        "A custom role defines what its users can see and do: sections, models and operations. Roles are the {option} option of your server, the same in every environment. Admins always have full access.",
        { option: <code>roles</code> }
      )}
    >
      {!roles ? (
        <SettingsSkeleton />
      ) : (
        <>
          {!enabled && (
            <div className="mb-6">
              <UpgradeNotice feature="roles">
                {t("Without a custom role, a member sees all the data and dashboards, and has no access to the settings.")}
                {roles.length > 0 && ` ${t("The users of the roles below cannot sign in without the license.")}`}
              </UpgradeNotice>
            </div>
          )}
          {roles.length === 0 && enabled && (
            <EmptyState
              icon={ShieldCheck}
              title={t("No custom role yet")}
              description={t(
                "Members see all the data and dashboards. Declare a role in the “roles” option of your server to limit what some users can see and do, then give it to them in “users”."
              )}
            />
          )}
          {roles.map((role) => (
            <RoleCard key={role.key} role={role} modelNames={modelNames} />
          ))}
        </>
      )}
    </SettingsPage>
  );
};

export default RolesSettings;
