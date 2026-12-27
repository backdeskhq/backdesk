// Everything about the brand of the product is here ("Backdesk" is a working name).
// The name and logo shown in the app shell are the ones of the customer's back-office (bootstrap.app), not these

export const BRAND_NAME = "Backdesk";

// Placeholder domain
const SITE_URL = "https://backdesk.dev";

export const BRAND_URLS = {
  site: SITE_URL,
  pricing: `${SITE_URL}/pricing`,
  docs: `${SITE_URL}/docs`,
};

// Object injected in index.html by the server: { base: "/admin", api: "/admin/api" }
export const RUNTIME_GLOBAL = "__BACKDESK__";

// Mount path used when the page is not served by the package (Vite dev server)
export const DEFAULT_BASE = "/admin";

// Prefix of the keys saved in the browser (theme, rows per page…). The theme key is also read in index.html
export const STORAGE_PREFIX = "bd-";

// Environment variable the server reads the license key from
export const LICENSE_ENV = "BACKDESK_LICENSE";

// Name of the MCP server in the client configuration snippets
export const MCP_SERVER_NAME = "backdesk";
