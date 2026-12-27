// The only place where the product name lives on the server side.
// Rename with a search on `backdesk` / `Backdesk` / `BACKDESK` / `bd_`.
module.exports = {
  name: 'Backdesk',
  slug: 'backdesk',
  // Session cookie
  cookieName: 'bd_session',
  // Collection (MongoDB) / table (SQL) that holds everything Backdesk owns
  tableName: '_backdesk',
  // Global injected in index.html for the UI
  globalName: '__BACKDESK__',
  // Environment variable that may carry the license key
  licenseEnv: 'BACKDESK_LICENSE',
  // License key prefix (format version)
  licensePrefix: 'BD1',
  // Agent keys (MCP)
  agentTokenPrefix: 'bd_agent_',
  mcpServerName: 'backdesk',
  mcpRealm: 'backdesk-mcp',
  // Console prefix
  logPrefix: '[backdesk]'
};
