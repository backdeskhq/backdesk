import dayjs from "../helpers/dates";
import { useNavigate } from "react-router";
import _ from "lodash";
import prettyBytes from "pretty-bytes";
import { ExternalLink, Link2 } from "lucide-react";
import { Badge, Tooltip, cn } from "@/ui";

import utils from "../helpers/utils";
import currencies from "../helpers/currencies";
import modelsUtils from "../helpers/models";
import randomColor from "randomcolor";
import { JsonBlock, jsonSummary } from "./JsonBlock";
import { appHref } from "../helpers/runtime";
import { MaskDots, isMasked } from "./MaskedValue";
import { t } from "@/i18n";

// Value of a field, in the lists (concat = true: compact) and in the item page (concat = false: full)

const successWords = [
  "confirmed",
  "accepted",
  "created",
  "validated",
  "yes",
  "oui",
  "paid",
  "1st_part",
  "active",
  "done",
];
const warningWords = ["in_progress", "sent", "asked", "in-wallet", "pending", "waiting"];
const dangerWords = [
  "failed",
  "refused",
  "rejected",
  "non",
  "warning",
  "error",
  "canceled",
  "cancelled",
  "past_due",
  "overdue",
  "unpaid",
  "expired",
  "churned",
];

// Color of the dot of a label: status words have a fixed color, other values a stable color from their text
const labelDotColor = (value) => {
  const text = String(value).toLowerCase();
  if (successWords.includes(text)) {
    return "#2E9D5B";
  }
  if (warningWords.includes(text)) {
    return "#E08A2E";
  }
  if (dangerWords.includes(text)) {
    return "#D93F3F";
  }
  if (text === "no" || text === "none") {
    return "#B4B4BE";
  }
  try {
    return randomColor({ seed: text, luminosity: "bright", format: "hex" });
  } catch (e) {
    return "#B4B4BE";
  }
};

// label: the text shown when it is not the value itself (the color always comes from the value)
const LabelBadge = ({ value, label }) => (
  <Badge className="max-w-[220px]">
    <span
      className="size-1.5 shrink-0 rounded-full"
      style={{ backgroundColor: labelDotColor(value) }}
      aria-hidden="true"
    />
    <span className="truncate">{label || String(value)}</span>
  </Badge>
);

const RefLink = ({ href, onClick, modelRef, label, title }) => (
  <Tooltip label={modelRef ? t("Open {name}", { name: modelRef.toLowerCase() }) : t("Open item")}>
    <a
      href={href || "#"}
      onClick={onClick}
      title={title}
      className="inline-flex max-w-full items-center gap-1 font-medium text-primary-hover no-underline hover:underline"
    >
      <Link2 className="size-3 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </a>
  </Tooltip>
);

const FieldValue = (props) => {
  const navigate = useNavigate();

  const getRefPath = (targetId, modelRef) => {
    const modelSlug = utils.getModelSlug(modelRef);
    if (!modelSlug) {
      return null;
    }
    return modelsUtils.getModelItemPath(modelSlug, targetId);
  };

  // Real url of the item, for a cmd/ctrl click (the router adds the mount path itself)
  const refHref = (targetId, modelRef) => {
    const path = getRefPath(targetId, modelRef);
    return path ? appHref(path) : null;
  };

  const goToRef = (e, targetId, modelRef) => {
    e.stopPropagation();
    // Let the browser open a new tab on cmd/ctrl+click
    if (e.metaKey || e.ctrlKey) {
      return;
    }
    e.preventDefault();
    const refPath = getRefPath(targetId, modelRef);
    if (refPath) {
      navigate(refPath);
    }
  };

  const stopPropagation = (e) => e.stopPropagation();

  const { data, attr, modelConfig } = props;
  const concat = typeof props.concat === "boolean" ? props.concat : true;

  if (!data || !attr || !modelConfig) {
    return t("Invalid field");
  }

  const value = _.get(data, attr);

  // Important to be here, some case need to know if value is undefined or not
  if (typeof value === "undefined" || value === null || value === "") {
    return <span className="text-disabled">—</span>;
  }

  // The value stayed on the server (`access: 'masked'` or `'reveal'`)
  if (isMasked(value)) {
    return <MaskDots />;
  }

  const shorten = (text) =>
    concat && typeof text === "string" && text.length > 60 ? `${text.substring(0, 60)}…` : text;

  const fieldProperties = (modelConfig.properties || []).find((key) => key.path === attr);

  // Unknown field: raw value
  if (!fieldProperties) {
    if (typeof value === "object") {
      return concat ? <Badge variant="code">{jsonSummary(value)}</Badge> : <JsonBlock value={value} />;
    }
    return <bdi>{shorten(String(value))}</bdi>;
  }

  // UI configuration of the field (display type)
  const matchingField = modelConfig.fields && modelConfig.fields.find((f) => f.name === attr);
  // A picture stored in the field itself (data URL) is shown as a picture, even before the field is configured
  const isInlineImage =
    typeof value === "string" &&
    /^data:image\/[a-z0-9.+-]+[;,]/i.test(value) &&
    (!matchingField || !matchingField.display_type || matchingField.display_type === "default");
  if ((matchingField && matchingField.display_type === "image") || isInlineImage) {
    return (
      <img
        src={value}
        alt=""
        className={cn("block rounded border border-solid border-border object-cover", concat ? "size-7" : "size-16")}
      />
    );
  } else if (matchingField && matchingField.display_type === "currency") {
    const currency =
      matchingField.currency_code && currencies[matchingField.currency_code]
        ? currencies[matchingField.currency_code].symbol
        : "$";
    return (
      <span className="tabular-nums">{`${utils.displayAmount(
        value,
        matchingField.amounts_in_cents
      )} ${currency}`}</span>
    );
  } else if (matchingField && matchingField.display_type === "bytes") {
    return typeof value === "number" ? prettyBytes(value) : value;
  }

  const type = fieldProperties.type || "";

  // A list of texts declared `display_type: 'tags'` (a JSON column that holds an array): labels
  if (matchingField && matchingField.display_type === "tags" && Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-disabled">—</span>;
    }
    const shown = concat ? value.slice(0, 2) : value;
    return (
      <span className={cn("inline-flex items-center gap-1", !concat && "flex-wrap")}>
        {shown.map((item, key) => (
          <LabelBadge key={key} value={typeof item === "object" ? JSON.stringify(item) : item} />
        ))}
        {concat && value.length > shown.length && (
          <span className="text-2xs text-muted">+{value.length - shown.length}</span>
        )}
      </span>
    );
  }

  // References (ObjectID or Number with a ref) -----------------------------------------
  if (type.toLowerCase() === "objectid" || type === "Number") {
    if ((fieldProperties.ref || fieldProperties.refPath) && value && value.id && value.label) {
      const modelRef = fieldProperties.refPath ? data[fieldProperties.refPath] : fieldProperties.ref;
      return (
        <RefLink
          href={refHref(value.id, modelRef)}
          onClick={(e) => goToRef(e, value.id, modelRef)}
          modelRef={modelRef}
          label={value.label}
          title={value.id}
        />
      );
    }
    if (fieldProperties.ref && value && !value.id) {
      return <span className="text-disabled">—</span>;
    }
    return <span className="tabular-nums">{typeof value === "string" ? value : JSON.stringify(value)}</span>;
  }

  // String -------------------------------------------------------------------------------
  if (type === "String") {
    if (fieldProperties.enum) {
      return <LabelBadge value={value} />;
    }
    if (utils.validateUrl(value)) {
      return (
        <a
          href={utils.getSafeLink(value)}
          target="_blank"
          rel="noreferrer"
          onClick={stopPropagation}
          className="inline-flex max-w-full items-center gap-1 text-primary-hover no-underline hover:underline"
        >
          <span className={cn(concat && "max-w-[240px]", "truncate")}>{value}</span>
          <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
        </a>
      );
    }
    // <bdi>: a value keeps its own direction ("#admin", an email) in a right-to-left interface
    return concat ? <bdi>{shorten(value)}</bdi> : <bdi className="whitespace-pre-wrap">{value}</bdi>;
  }

  // Array of strings: labels -------------------------------------------------------------
  if (type === "ArrayOfString") {
    if (!value || value.length === 0) {
      return <span className="text-disabled">—</span>;
    }
    const maxElementCount = 2;
    const shown = concat ? value.slice(0, maxElementCount) : value;
    return (
      <span className={cn("inline-flex items-center gap-1", !concat && "flex-wrap")}>
        {shown.map((v, key) => (
          <LabelBadge key={key} value={v} />
        ))}
        {concat && value.length > maxElementCount && (
          <span className="text-2xs text-muted">+{value.length - maxElementCount}</span>
        )}
      </span>
    );
  }

  // Dates --------------------------------------------------------------------------------
  if (type === "Date" || type === "DateOnly") {
    const dateObject = dayjs(value);
    // Formats of the language of the interface: "Sep 4, 2026 8:30 PM" / "4 sept. 2026 20:30"
    const format = type === "Date" ? t("DD MMM YYYY, HH:mm") : t("DD MMM YYYY");
    return <span className="tabular-nums">{dateObject.isValid() ? dateObject.format(format) : value}</span>;
  }

  // Boolean ------------------------------------------------------------------------------
  if (type === "Boolean") {
    return <LabelBadge value={value ? "yes" : "no"} label={value ? t("yes") : t("no")} />;
  }

  // JSON, arrays -------------------------------------------------------------------------
  if (type === "Mixed" || type === "JSON" || type.startsWith("Array")) {
    if (typeof value === "object") {
      return concat ? <Badge variant="code">{jsonSummary(value)}</Badge> : <JsonBlock value={value} />;
    }
    return <bdi>{shorten(String(value))}</bdi>;
  }

  return <bdi>{typeof value === "object" ? JSON.stringify(value) : shorten(String(value))}</bdi>;
};

export default FieldValue;
