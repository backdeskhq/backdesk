import { DEFAULT_BASE, RUNTIME_GLOBAL } from "../brand";

// Where the app is mounted in the host application. The server injects window.__BACKDESK__ in index.html;
// in dev (Vite) the defaults are used and the API is proxied

const injected = window[RUNTIME_GLOBAL] || {};
const trim = (path) => String(path).replace(/\/+$/, "");

// Mount path, without trailing slash: "/admin" (basename of the router)
export const basePath = trim(injected.base || DEFAULT_BASE);

// Root of the JSON API: "/admin/api"
export const apiBase = trim(injected.api || `${basePath}/api`);

// Real url of a path of the app, for the links that do not go through the router (href, window.open, redirects)
// A URL of the host application given by the server (`loginUrl`, `logoutUrl`): "{url}" becomes the address of
// the current page, so that the application can send the visitor back
export const externalUrl = (template) => String(template).replace(/\{url\}/g, encodeURIComponent(window.location.href));

// appHref("/data/users/all") => "/admin/data/users/all"
export const appHref = (path = "/") => `${basePath}${path.startsWith("/") ? path : `/${path}`}`;
