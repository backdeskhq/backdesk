import { Copy } from "lucide-react";
import { Button, cn } from "@/ui";

import { copyText } from "../helpers/clipboard";
import { t } from "@/i18n";

// Read-only value with a copy button (links, tokens). multiline: a block of code (configuration snippets)
const CopyField = ({ value, label, multiline = false, className }) => (
  <div className={cn("flex gap-2", multiline ? "items-start" : "items-center", className)}>
    {multiline ? (
      <pre className="m-0 max-h-56 min-w-0 flex-1 overflow-auto rounded border border-solid border-border bg-sidebar px-2.5 py-2 font-mono text-xs leading-5 text-foreground">
        {value}
      </pre>
    ) : (
      <input
        type="text"
        readOnly
        value={value}
        aria-label={label}
        onFocus={(e) => e.target.select()}
        className="h-8 min-w-0 flex-1 rounded border border-solid border-border bg-sidebar px-2.5 font-mono text-xs text-foreground outline-none"
      />
    )}
    <Button onClick={() => copyText(value)} aria-label={label ? t("Copy {label}", { label }) : t("Copy the value")}>
      <Copy aria-hidden="true" />
      {t("Copy")}
    </Button>
  </div>
);

export default CopyField;
