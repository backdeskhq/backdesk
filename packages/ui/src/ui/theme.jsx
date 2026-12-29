import React from "react";
import { Monitor, Moon, Sun, SunMoon } from "lucide-react";
import {
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "./dropdown-menu";
import { STORAGE_PREFIX } from "../brand";
import { msg, t } from "../i18n";

// Theme of the app: "light", "dark" or "system" (follows the OS), saved in the browser.
// The "dark" class on <html> switches the design tokens (src/ui/styles.css). index.html applies it before
// the first paint, this module keeps it up to date (choice of the user, change of the OS theme, other tabs)
// const { preference, resolved, setPreference } = useTheme();

const STORAGE_KEY = `${STORAGE_PREFIX}theme`;
const media = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set();

export const getThemePreference = () => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch (e) {
    return "system";
  }
};

const resolveTheme = (preference) => (preference === "system" ? (media.matches ? "dark" : "light") : preference);

const applyTheme = () => {
  document.documentElement.classList.toggle("dark", resolveTheme(getThemePreference()) === "dark");
  listeners.forEach((listener) => listener());
};

export const setThemePreference = (preference) => {
  try {
    if (preference === "system") {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, preference);
    }
  } catch (e) {
    // Storage blocked: the theme still applies until the page is reloaded
    document.documentElement.classList.toggle("dark", resolveTheme(preference) === "dark");
    return;
  }
  applyTheme();
};

media.addEventListener("change", applyTheme);
window.addEventListener("storage", (e) => e.key === STORAGE_KEY && applyTheme());
applyTheme();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useTheme = () => {
  const preference = React.useSyncExternalStore(subscribe, getThemePreference);
  const resolved = React.useSyncExternalStore(subscribe, () => resolveTheme(getThemePreference()));
  return { preference, resolved, setPreference: setThemePreference };
};

// A design token as a plain color, for the libraries that draw on a canvas (Chart.js): "rgba(61, 99, 221, 1)".
// Read at render time: the components that use it call useTheme() to be drawn again when the theme changes
export const tokenColor = (name, alpha = 1) => {
  const channels = getComputedStyle(document.documentElement).getPropertyValue(`--am-${name}`).trim().split(/\s+/);
  return `rgba(${channels.join(", ")}, ${alpha})`;
};

// label: translated when it is shown, with t(option.label)
export const themeOptions = [
  { value: "system", label: msg("System"), icon: Monitor },
  { value: "light", label: msg("Light"), icon: Sun },
  { value: "dark", label: msg("Dark"), icon: Moon },
];

// "Theme" entry of the user menus, with the 3 choices in a submenu
export const ThemeSubMenu = () => {
  const { preference, setPreference } = useTheme();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <SunMoon aria-hidden="true" /> {t("Theme")}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <DropdownMenuRadioGroup value={preference} onValueChange={setPreference}>
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={(e) => e.preventDefault()}>
              <Icon aria-hidden="true" /> {t(label)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
};
