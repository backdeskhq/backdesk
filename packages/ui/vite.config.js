import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Mount path used by the dev server only: in production the server injects the real one (window.__BACKDESK__)
const DEV_BASE = "/admin/";
// Host app that mounts the package in dev (examples/sqlite or examples/mongoose)
const DEV_SERVER = process.env.BACKDESK_DEV_SERVER || "http://localhost:3050";
const DEV_PORT = Number(process.env.BACKDESK_UI_PORT) || 5173;

// npm run dev: dev server on http://localhost:5173/admin/, the API and the MCP endpoint are proxied to DEV_SERVER
// npm run build: build in ../backdesk/ui, shipped in the npm package and served by its Express router
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Relative urls in the build: the server rewrites "./assets/" with the mount path of the host app
  base: command === "serve" ? DEV_BASE : "./",
  resolve: {
    // import { Button } from "@/ui"
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Dependencies only reached by a lazy import or a rarely opened screen: pre-bundled at the start of the dev server,
  // otherwise Vite discovers them late and reloads the page
  optimizeDeps: {
    include: [
      // src/auth/passwordScore.js
      "@zxcvbn-ts/core",
      "@zxcvbn-ts/language-common/dist/adjacencyGraphs.json.mjs",
      "@zxcvbn-ts/language-common/dist/passwords.json.mjs",
      "@zxcvbn-ts/language-en/dist/wikipedia.json.mjs",
      "@zxcvbn-ts/language-en/dist/firstnames.json.mjs",
      "@zxcvbn-ts/language-en",
      // src/forms/JsonEditor.jsx
      "@monaco-editor/react",
      "monaco-editor/editor/editor.api",
      "monaco-editor/language/json/monaco.contribution",
    ],
  },
  // Every file of the app is imported from src: the server only serves index.html and /assets
  publicDir: false,
  server: {
    port: DEV_PORT,
    strictPort: true,
    proxy: {
      [`${DEV_BASE}api`]: DEV_SERVER,
      [`${DEV_BASE}mcp`]: DEV_SERVER,
    },
  },
  build: { outDir: "../backdesk/ui", emptyOutDir: true },
}));
