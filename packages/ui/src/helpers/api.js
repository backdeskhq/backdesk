import axios from "axios";
import { serializeParams } from "./query-params";
import { apiBase, appHref, basePath } from "./runtime";
import { openUpgradeDialog } from "../license/upgrade";

// The only HTTP client of the app: same origin, session in an httpOnly cookie.
// api.get("/app/users") => GET <mount>/api/app/users, resolves with the JSON body

const api = axios.create({
  baseURL: apiBase,
  withCredentials: true,
  paramsSerializer: { serialize: serializeParams },
});

api.interceptors.request.use((config) => {
  config.headers.set("Content-Type", "application/json");
  // Required by the server on every non-GET request (CSRF protection)
  config.headers.set("X-Requested-With", "XMLHttpRequest");
  return config;
});

// Path of the app currently displayed (without the mount path), to come back to it after the login
const currentAppPath = () => {
  const { pathname, search } = window.location;
  const path = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || "/" : "/";
  return `${path}${search}`;
};

// The session ended (expired, user removed from the configuration…): back to the login, which returns to the current page
export const redirectToLogin = () => {
  const path = currentAppPath();
  if (/^\/login(\/|\?|$)/.test(path)) {
    return;
  }
  const search = path !== "/" ? `?next=${encodeURIComponent(path)}` : "";
  window.location.assign(`${appHref("/login")}${search}`);
};

api.interceptors.response.use(
  (response) => (response ? response.data : null),
  (error) => {
    const response = error && error.response;
    const data = response && response.data;
    const url = (error && error.config && error.config.url) || "";
    // The auth endpoints answer 401 for wrong credentials: handled by their own screens
    if (response && response.status === 401 && data && data.code === "not_authenticated" && !url.startsWith("/auth/")) {
      redirectToLogin();
    } else if (response && response.status === 402 && data && data.code === "license_required") {
      openUpgradeDialog(data.feature);
    }
    return Promise.reject(error);
  }
);

export default api;
