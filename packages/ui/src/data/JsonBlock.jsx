import React from "react";
import { cn } from "@/ui";
import { tn } from "@/i18n";

// Light, read-only JSON viewer with syntax colors (rendered as React elements, no HTML injection)
const tokenRegex =
  /("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

const tokenClass = (token) => {
  if (token.startsWith('"')) {
    return /:\s*$/.test(token) ? "text-primary-hover" : "text-[#1E7A43] dark:text-[#6FCF97]";
  }
  if (token === "true" || token === "false" || token === "null") {
    return "text-[#9A4A00] dark:text-[#F2A65E]";
  }
  return "text-[#7C3AED] dark:text-[#B794F6]";
};

const highlight = (json) => {
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = tokenRegex.exec(json)) !== null) {
    if (match.index > lastIndex) {
      parts.push(json.slice(lastIndex, match.index));
    }
    parts.push(
      <span key={match.index} className={tokenClass(match[0])}>
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }
  parts.push(json.slice(lastIndex));
  tokenRegex.lastIndex = 0;
  return parts;
};

export const JsonBlock = ({ value, className }) => {
  const json = React.useMemo(() => {
    try {
      return JSON.stringify(value, null, 2);
    } catch (e) {
      return String(value);
    }
  }, [value]);

  return (
    <pre
      className={cn(
        "m-0 max-h-[360px] overflow-auto whitespace-pre rounded border border-solid border-border bg-sidebar px-3 py-2.5 font-mono text-xs leading-[19px] text-secondary",
        className
      )}
    >
      {highlight(json)}
    </pre>
  );
};

// "{…} 4 keys" / "[…] 3 items": compact summary of a JSON value in the lists
export const jsonSummary = (value) => {
  if (Array.isArray(value)) {
    return tn("[…] {count} item", "[…] {count} items", value.length);
  }
  const count = Object.keys(value || {}).length;
  return tn("{…} {count} key", "{…} {count} keys", count);
};
