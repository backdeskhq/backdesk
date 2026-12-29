import React from "react";
import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor/editor/editor.api";
import "monaco-editor/language/json/monaco.contribution";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import JsonWorker from "monaco-editor/language/json/json.worker?worker";
import { useTheme } from "@/ui";
import { t } from "@/i18n";

// Monaco is served by the app (not by a CDN), with the JSON language only.
// This module is big: FieldEditor loads it when a JSON field is shown
self.MonacoEnvironment = {
  getWorker: (workerId, label) => (label === "json" ? new JsonWorker() : new EditorWorker()),
};
loader.config({ monaco });

// Dark theme of Monaco on the background of the app (--am-background of the dark theme, src/ui/styles.css)
monaco.editor.defineTheme("am-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [],
  colors: { "editor.background": "#161619", "editor.lineHighlightBackground": "#1E1E22" },
});

// JSON (Mixed, arrays of objects): the value is only applied when the text is valid JSON
const JsonEditor = ({ value, onChange }) => {
  const [error, setError] = React.useState("");
  const { resolved } = useTheme();
  return (
    <div>
      <div className="overflow-hidden rounded border border-solid border-border-strong">
        <Editor
          height="240px"
          theme={resolved === "dark" ? "am-dark" : "vs"}
          defaultLanguage="json"
          value={JSON.stringify(value, null, 2)}
          onChange={(text) => {
            try {
              onChange(JSON.parse(text));
              setError("");
            } catch (e) {
              setError(t("Invalid JSON: the last valid value is kept"));
            }
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 12,
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            scrollbar: { alwaysConsumeMouseWheel: false },
          }}
        />
      </div>
      {error && <div className="mt-1 text-xs text-danger-text">{error}</div>}
    </div>
  );
};

export default JsonEditor;
