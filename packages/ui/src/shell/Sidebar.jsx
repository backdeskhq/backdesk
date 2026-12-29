import React from "react";
import { useHref, useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  Database,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Search,
  Settings2,
  User,
} from "lucide-react";
import {
  Avatar,
  CountBadge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Kbd,
  ThemeSubMenu,
  cn,
} from "@/ui";
import cacheHelper from "../helpers/cache";
import { useShell, orderDashboards } from "./useShell";
import { logout } from "../auth/session";
import BrandMark from "../brand/BrandMark";
import { BRAND_NAME, BRAND_URLS } from "../brand";
import { isFeatureEnabled } from "../license/upgrade";
import { msg, t } from "@/i18n";

// Points back to where the reading starts: to the right in Arabic and Urdu
const BackArrow = ({ className, ...props }) => <ArrowLeft className={cn(className, "rtl:rotate-180")} {...props} />;

// feature: needs the Pro license (the page stays visible on the free plan, with an upgrade state)
// label: translated when it is shown, with t(page.label)
export const settingsPages = [
  { value: "general", label: msg("General") },
  { value: "users", label: msg("Users") },
  { value: "roles", label: msg("Roles"), feature: "roles" },
  { value: "agents", label: msg("AI agents"), feature: "agents" },
  { value: "license", label: msg("License") },
];

// Role of the current user, as shown under the name of the app
export const roleLabel = () => {
  const role = cacheHelper.get("role");
  if (role === "admin") {
    return t("Admin");
  }
  return cacheHelper.get("role_name") || t("Member");
};

// label: translated when it is shown, with t(page.label)
export const collaborationPages = [
  { value: "updates", label: msg("Updates"), countKey: "updates", important: true },
  { value: "all", label: msg("All activities"), countKey: "all" },
  { value: "data", label: msg("Data operations"), countKey: "data" },
  { value: "discussions", label: msg("Discussions"), countKey: "discussions" },
  { value: "mentions", label: msg("Mentions"), countKey: "mentions" },
];

// Link of the sidebar: client side navigation, a cmd/ctrl click still opens a new tab
const NavItem = ({ to, active, icon: IconComp, children, level = 0, right, className }) => {
  const navigate = useNavigate();
  // Real url (with the mount path), for a cmd/ctrl click
  const href = useHref(to);
  const onClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-7 min-w-0 items-center gap-2 rounded px-2 text-sm font-medium no-underline hover:no-underline",
        active ? "bg-active text-foreground" : "text-secondary hover:bg-fill hover:text-foreground",
        // Inside a SubNav: lighter than the level above
        level === 2 && "h-[26px] ps-2 font-normal",
        level === 2 && !active && "text-subtle",
        className
      )}
      // The full label when it is cut
      title={typeof children === "string" ? children : undefined}
    >
      {IconComp && <IconComp className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
      {/* First level: a dot in the column of the icons, the label aligned with the one of the parent */}
      {level === 1 && (
        <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
          <span className={cn("size-1 rounded-full bg-current", active ? "opacity-100" : "opacity-40")} />
        </span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {right}
    </a>
  );
};

// Items of the third level (segments of a model), hanging from a guide line that starts under the dot of their parent;
// their labels are aligned with the one of the parent
const SubNav = ({ children }) => (
  <div className="my-0.5 ms-[15px] flex flex-col gap-px border-0 border-s border-solid border-border ps-2">
    {children}
  </div>
);

const GroupLabel = ({ icon: IconComp, children, actions }) => (
  <div className="group flex h-6 items-center gap-1.5 px-2 text-xs font-medium text-muted">
    {IconComp && <IconComp className="size-3.5 shrink-0" aria-hidden="true" />}
    <span className="flex-1">{children}</span>
    {actions}
  </div>
);

// Name and logo of the back-office (the customer's app, not the product), with the role of the user
const AppHeader = ({ app }) => (
  <div className="flex h-10 w-full items-center gap-2 px-2">
    <Avatar name={app.name} src={app.thumbnail || undefined} shape="square" size="md" tone="primary" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-semibold leading-4 text-foreground">{app.name}</span>
      <span className="truncate text-2xs leading-4 text-muted">{roleLabel()}</span>
    </span>
  </div>
);

const UserMenu = ({ currentUser, goTo }) => {
  const fullName = [currentUser.firstname, currentUser.lastname].filter(Boolean).join(" ") || currentUser.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="mt-2.5 flex h-10 w-full cursor-pointer items-center gap-2 rounded border-0 bg-transparent px-2 text-start font-sans hover:bg-fill"
        >
          <Avatar name={fullName} src={currentUser.thumbnail || undefined} tone="soft" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium leading-4 text-foreground">{fullName}</span>
            <span className="truncate text-2xs leading-4 text-muted">{currentUser.email}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="w-[220px]">
        <DropdownMenuItem onSelect={() => goTo(null, "/account")}>
          <User /> {t("Account")}
        </DropdownMenuItem>
        <ThemeSubMenu />
        {/* With the authentication of the host application, the session is ended there: only with its `logoutUrl` */}
        {(!cacheHelper.get("external_auth") || cacheHelper.get("logout_url")) && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem tone="danger" onSelect={() => logout(cacheHelper.get("logout_url"))}>
              <LogOut /> {t("Log out")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// Discreet mention of the product, at the bottom of the settings navigation. With a Pro license, who it
// was sold to: a key is personal, and one that was passed around shows the name of somebody else.
const PoweredBy = ({ app, license }) => (
  <div className="mt-auto flex flex-col gap-1 px-2">
    {license && license.plan === "pro" && license.valid !== false && license.email && (
      <span className="truncate text-2xs text-muted" title={t("Pro license of {email}", { email: license.email })}>
        {t("Licensed to {email}", { email: license.email })}
      </span>
    )}
    <a
      href={BRAND_URLS.site}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-1.5 text-2xs text-muted no-underline hover:text-secondary"
    >
      <BrandMark size={14} />
      {BRAND_NAME}
      {app.package && app.package.version ? ` ${app.package.version}` : ""}
    </a>
  </div>
);

const SidebarContent = ({ app, uiConfig, currentUser, goTo }) => {
  const shell = useShell();
  const path = useLocation().pathname;

  const isSectionVisible = (section) =>
    uiConfig.visible_sections.includes("*") || uiConfig.visible_sections.includes(section);
  const isSettingsPageVisible = (page) =>
    uiConfig.visible_settings_sections.includes("*") || uiConfig.visible_settings_sections.includes(page);
  const visibleSettingsPages = settingsPages.filter((page) => isSettingsPageVisible(page.value));

  // Settings mode: the sidebar lists the settings pages and the account ------------------------
  if (path.startsWith("/settings") || path.startsWith("/account")) {
    return (
      <nav aria-label={t("Settings")} className="flex h-full flex-col gap-4 px-2.5 py-3">
        <NavItem to="/" icon={BackArrow}>
          {t("Back to app")}
        </NavItem>
        {isSectionVisible("settings") && visibleSettingsPages.length > 0 && (
          <div className="flex flex-col gap-px">
            <GroupLabel>{app.name}</GroupLabel>
            {visibleSettingsPages.map((page) => (
              <NavItem
                key={page.value}
                to={`/settings/${page.value}`}
                active={path.startsWith(`/settings/${page.value}`)}
                right={
                  page.feature &&
                  !isFeatureEnabled(shell.license, page.feature) && (
                    <span className="text-2xs font-medium text-primary">Pro</span>
                  )
                }
              >
                {t(page.label)}
              </NavItem>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-px">
          <GroupLabel>{t("My account")}</GroupLabel>
          <NavItem to="/account" active={path.startsWith("/account")}>
            {t("Profile")}
          </NavItem>
        </div>
        <PoweredBy app={app} license={shell.license} />
      </nav>
    );
  }

  // App mode --------------------------------------------------------------------------------
  const permUi = cacheHelper.get("perm_ui") || uiConfig;
  const models = (cacheHelper.get("models") || []).filter(
    (model) => permUi.visible_models.includes("*") || permUi.visible_models.includes(model.slug)
  );

  const dashboards = orderDashboards(shell.dashboards);
  const inDashboards = path.startsWith(`/dashboard`);
  const inCollaboration = path.startsWith(`/collaboration`);
  const count = shell.feedCount || {};

  return (
    <nav aria-label={t("Main")} className="flex h-full flex-col gap-3.5 px-2.5 py-3">
      <AppHeader app={app} />

      <button
        type="button"
        onClick={() => shell.setPaletteOpen(true)}
        className="mt-2.5 flex h-[30px] w-full cursor-pointer items-center gap-2 rounded border border-solid border-border bg-background px-2 text-start font-sans text-sm text-muted hover:border-border-strong"
      >
        <Search className="size-3.5" aria-hidden="true" />
        <span className="flex-1">{t("Search or jump to…")}</span>
        <Kbd>⌘K</Kbd>
      </button>

      <div className="-mx-2.5 flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-2.5">
        <div className="flex flex-col gap-px">
          {/* Data: /data opens the first model */}
          {isSectionVisible("data") && (
            <>
              <NavItem to={`/data`} icon={Database}>
                {t("Data")}
              </NavItem>
              {models.length === 0 && <div className="py-1 ps-8 pe-2 text-xs text-muted">{t("No model available")}</div>}
              {models.map((model) => {
                const listPath = `/data/${model.slug}/`;
                const inModel = path.startsWith(listPath);
                const segments = cacheHelper.getModelSegments(model.slug) || [];
                return (
                  <React.Fragment key={model.slug}>
                    <NavItem
                      to={`/data/${model.slug}/all`}
                      level={1}
                      active={inModel && segments.length === 0}
                      // The open model, whose segments are listed under it
                      className={inModel && segments.length > 0 ? "text-foreground" : undefined}
                    >
                      {cacheHelper.getModelHumanName(model.slug)}
                    </NavItem>
                    {inModel && segments.length > 0 && (
                      <SubNav>
                        <NavItem
                          to={`/data/${model.slug}/all`}
                          level={2}
                          active={path.startsWith(`${listPath}all`)}
                        >
                          {t("All")}
                        </NavItem>
                        {segments.map((segment) => (
                          <NavItem
                            key={segment.code}
                            to={`/data/${model.slug}/${segment.code}`}
                            level={2}
                            active={path.startsWith(`${listPath}${segment.code}`)}
                          >
                            {segment.label}
                          </NavItem>
                        ))}
                      </SubNav>
                    )}
                  </React.Fragment>
                );
              })}
            </>
          )}

          {/* Dashboards */}
          {isSectionVisible("dashboard") && (
            <>
              <NavItem
                to={`/dashboard`}
                icon={LayoutDashboard}
                active={inDashboards && dashboards.length === 0}
              >
                {t("Dashboards")}
              </NavItem>
              {dashboards.map((dashboard) => {
                const to = `/dashboard/${dashboard.slug}`;
                const active = path === to || path.startsWith(`${to}/`);
                return (
                  <NavItem key={dashboard._id} to={to} level={1} active={active}>
                    {dashboard.name}
                  </NavItem>
                );
              })}
            </>
          )}

          {/* Collaboration */}
          {isSectionVisible("collaboration") && (
            <>
              <NavItem
                to={`/collaboration/all`}
                icon={MessageSquare}
                right={count.updates > 0 && <CountBadge>{count.updates}</CountBadge>}
              >
                {t("Collaboration")}
              </NavItem>
              {inCollaboration &&
                collaborationPages.map((page) => (
                  <NavItem
                    key={page.value}
                    to={`/collaboration/${page.value}`}
                    level={1}
                    active={path === `/collaboration/${page.value}`}
                    right={
                      count[page.countKey] > 0 && (
                        <span className={cn("text-xs", page.important ? "font-semibold text-primary" : "text-muted")}>
                          {count[page.countKey]}
                        </span>
                      )
                    }
                  >
                    {t(page.label)}
                  </NavItem>
                ))}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-px">
        {isSectionVisible("settings") && visibleSettingsPages.length > 0 && (
          <NavItem to={`/settings`} icon={Settings2}>
            {t("Settings")}
          </NavItem>
        )}
        <UserMenu currentUser={currentUser} goTo={goTo} />
      </div>
    </nav>
  );
};

// "main-sidebar": becomes a drawer on small screens (< 1024px, see the app shell rules in src/ui/styles.css),
// the top padding leaves room for the burger button there
const Sidebar = (props) => (
  <aside className="main-sidebar flex h-full w-[240px] shrink-0 flex-col border-0 border-e border-solid border-border bg-sidebar max-lg:pt-12">
    <SidebarContent {...props} />
  </aside>
);

export default Sidebar;
