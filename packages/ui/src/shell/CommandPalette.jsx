import React from "react";
import {
  Database,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Search,
  Settings2,
  Users,
  User,
} from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandFooter,
  Kbd,
  themeOptions,
  useTheme,
} from "@/ui";
import { defaultFilter } from "cmdk";
import cacheHelper from "../helpers/cache";
import { useShell, orderDashboards } from "./useShell";
import { settingsPages, collaborationPages } from "./Sidebar";
import { logout } from "../auth/session";
import { t } from "@/i18n";

// ⌘K / Ctrl+K: jump to any page of the app, search in a model, run an action
const CommandPalette = ({ app, uiConfig, goTo }) => {
  const shell = useShell();
  const theme = useTheme();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        shell.setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!shell.paletteOpen) {
      setQuery("");
    }
  }, [shell.paletteOpen]);

  const isSectionVisible = (section) =>
    uiConfig.visible_sections.includes("*") || uiConfig.visible_sections.includes(section);
  const isSettingsPageVisible = (page) =>
    uiConfig.visible_settings_sections.includes("*") || uiConfig.visible_settings_sections.includes(page);

  const permUi = cacheHelper.get("perm_ui") || uiConfig;
  const models = isSectionVisible("data")
    ? (cacheHelper.get("models") || []).filter(
        (model) => permUi.visible_models.includes("*") || permUi.visible_models.includes(model.slug)
      )
    : [];
  const dashboards = isSectionVisible("dashboard") ? orderDashboards(shell.dashboards) : [];
  const trimmedQuery = query.trim();

  // "Search in" entries always match the typed text and come first, the others use the cmdk filter
  const filter = (value, search, keywords) =>
    value.startsWith("search-in-") ? 1 : defaultFilter(value, search, keywords);

  // One whole sentence per theme: the word order changes with the language
  const themeCommand = (value) => {
    if (value === "system") {
      return t("Use the system theme");
    }
    return value === "dark" ? t("Switch to the dark theme") : t("Switch to the light theme");
  };

  const run = (fn) => () => {
    shell.setPaletteOpen(false);
    fn();
  };

  return (
    <CommandDialog open={shell.paletteOpen} onOpenChange={shell.setPaletteOpen} filter={filter}>
      <CommandInput placeholder={t("Search or type a command…")} value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>{t("No results for “{query}”", { query: trimmedQuery })}</CommandEmpty>

        {/* Search the typed text in a model */}
        {trimmedQuery && models.length > 0 && (
          <CommandGroup heading={t("Search in")}>
            {models.map((model) => (
              <CommandItem
                key={model.slug}
                value={`search-in-${model.slug}`}
                onSelect={run(() =>
                  goTo(null, `/data/${model.slug}/all?search=${encodeURIComponent(trimmedQuery)}`)
                )}
              >
                <Search />
                <span>
                  {t("Search “{query}” in {name}", {
                    query: trimmedQuery,
                    name: cacheHelper.getModelHumanName(model.slug),
                  })}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {models.length > 0 && (
          <CommandGroup heading={t("Data")}>
            {models.map((model) => (
              <CommandItem
                key={model.slug}
                value={`data ${cacheHelper.getModelHumanName(model.slug)} ${model.slug}`}
                onSelect={run(() => goTo(null, `/data/${model.slug}/all`))}
              >
                <Database /> {cacheHelper.getModelHumanName(model.slug)}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {dashboards.length > 0 && (
          <CommandGroup heading={t("Dashboards")}>
            {dashboards.map((dashboard) => (
              <CommandItem
                key={dashboard._id}
                value={`dashboard ${dashboard.name}`}
                onSelect={run(() => goTo(null, `/dashboard/${dashboard.slug}`))}
              >
                <LayoutDashboard /> {dashboard.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {isSectionVisible("collaboration") && (
          <CommandGroup heading={t("Collaboration")}>
            {collaborationPages.map((page) => (
              <CommandItem
                key={page.value}
                value={`collaboration ${page.label} ${t(page.label)}`}
                onSelect={run(() => goTo(null, `/collaboration/${page.value}`))}
              >
                <MessageSquare /> {t(page.label)}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {isSectionVisible("settings") && (
          <CommandGroup heading={t("Settings")}>
            {settingsPages
              .filter((page) => isSettingsPageVisible(page.value))
              .map((page) => (
                <CommandItem
                  key={page.value}
                  value={`settings ${page.label} ${t("Settings")} ${t(page.label)}`}
                  onSelect={run(() => goTo(null, `/settings/${page.value}`))}
                >
                  <Settings2 /> {t("Settings › {page}", { page: t(page.label) })}
                </CommandItem>
              ))}
          </CommandGroup>
        )}

        <CommandGroup heading={t("Actions")}>
          {isSectionVisible("settings") && isSettingsPageVisible("users") && (
            <CommandItem
              value={`action users teammates who has access ${t("See the users")}`}
              onSelect={run(() => goTo(null, "/settings/users"))}
            >
              <Users /> {t("See the users")}
            </CommandItem>
          )}
          <CommandItem
            value={`action account profile password ${t("Account")}`}
            onSelect={run(() => goTo(null, "/account"))}
          >
            <User /> {t("Account")}
          </CommandItem>
          {themeOptions
            .filter(({ value }) => value !== theme.preference)
            .map(({ value, label, icon: Icon }) => (
              <CommandItem
                key={value}
                value={`action theme appearance ${label} ${value === "dark" ? "dark mode" : ""} ${themeCommand(value)}`}
                onSelect={run(() => theme.setPreference(value))}
              >
                <Icon /> {themeCommand(value)}
              </CommandItem>
            ))}
          {(!cacheHelper.get("external_auth") || cacheHelper.get("logout_url")) && (
            <CommandItem
              value={`action log out logout sign out ${t("Log out")}`}
              onSelect={run(() => logout(cacheHelper.get("logout_url")))}
            >
              <LogOut /> {t("Log out")}
            </CommandItem>
          )}
        </CommandGroup>
      </CommandList>
      <CommandFooter>
        <span>
          <Kbd>↑</Kbd> <Kbd>↓</Kbd> {t("navigate")}
        </span>
        <span>
          <Kbd>↵</Kbd> {t("open")}
        </span>
        <span className="ms-auto">{app.name}</span>
      </CommandFooter>
    </CommandDialog>
  );
};

export default CommandPalette;
