import React from "react";
import { MentionsInput, Mention } from "react-mentions";
import { Button, cn } from "@/ui";

import cacheHelper from "../helpers/cache";
import { t } from "@/i18n";

// Comment box with @mentions of the other users. onSubmit(text) returns a promise; the box is emptied when it resolves
// Cmd/Ctrl + Enter sends the comment

// Styles of react-mentions (inline styles: the library does not take class names for its inner parts)
const mentionsStyle = {
  "&multiLine": {
    control: { minHeight: 44 },
    highlighter: { padding: 0, border: 0, lineHeight: "20px" },
    input: { padding: 0, border: 0, outline: "none", lineHeight: "20px", overflow: "auto" },
  },
  suggestions: {
    zIndex: 30,
    backgroundColor: "rgb(var(--am-background))",
    border: "1px solid rgb(var(--am-border-strong))",
    borderRadius: 8,
    padding: 4,
    boxShadow: "var(--am-shadow-popover)",
    item: {
      padding: "4px 8px",
      borderRadius: 5,
      fontSize: 13,
      "&focused": { backgroundColor: "rgb(var(--am-fill))" },
    },
  },
};
const isApple = /Mac|iPhone|iPad/.test(navigator.platform || "");

const mentionStyle = { backgroundColor: "rgb(var(--am-primary-soft))", borderRadius: 3 };

// placeholder and submitLabel: already translated, "Leave a comment, @ to mention…" and "Comment" by default
const Composer = ({ onSubmit, placeholder, submitLabel, className }) => {
  const [comment, setComment] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState("");
  const teammates = cacheHelper.get("teammates_without_current") || [];

  const submit = (e) => {
    e.preventDefault();
    if (!comment.trim() || sending) {
      return;
    }
    setSending(true);
    setError("");
    Promise.resolve(onSubmit(comment))
      .then(() => setComment(""))
      .catch(() => setError(t("The comment could not be sent, please try again.")))
      .finally(() => setSending(false));
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      submit(e);
    }
  };

  return (
    <form onSubmit={submit} className={className}>
      <div className="rounded-lg border border-solid border-border bg-background px-3 py-2.5 focus-within:border-border-strong">
        <MentionsInput
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onKeyDown={onKeyDown}
          style={mentionsStyle}
          className="text-sm text-foreground"
          allowSuggestionsAboveCursor={true}
          placeholder={placeholder || t("Leave a comment, @ to mention…")}
          aria-label={t("Comment")}
        >
          <Mention trigger="@" data={teammates} style={mentionStyle} />
        </MentionsInput>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-2xs text-muted max-sm:hidden">{isApple ? t("⌘ + Enter to send") : t("Ctrl + Enter to send")}</span>
          <Button type="submit" variant="primary" size="sm" disabled={!comment.trim() || sending}>
            {sending ? t("Sending…") : submitLabel || t("Comment")}
          </Button>
        </div>
      </div>
      {error && <div className={cn("mt-2 text-xs text-danger-text")}>{error}</div>}
    </form>
  );
};

export default Composer;
