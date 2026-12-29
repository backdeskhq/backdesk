import { X } from "lucide-react";
import { Button } from "@/ui";
import { t } from "@/i18n";

import cacheHelper from "../helpers/cache";
import dayjs from "../helpers/dates";
import modelsUtils from "../helpers/models";
import { cleanFilters, operatorLabel, operatorNeedsValue } from "./QueryBuilderLines";

// The filters applied to a list, readable at a glance under its toolbar: one chip per filter
// ("Status is open"), a group in brackets, each removable on its own.
// filters: { operator: "and" | "or", list }; onChange(filters) applies what is left

// "2026-12-05": a day, without a time
const isDay = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

const valueText = (field, value, operator) => {
  // The two bounds of an "is between" filter
  if (operator === "is_between" && Array.isArray(value)) {
    return value.map((bound) => valueText(field, bound)).join(" – ");
  }
  // The values of an "is one of" filter
  if (Array.isArray(value)) {
    return value.map(String).join(", ");
  }
  if (value !== null && typeof value === "object") {
    // A referenced item chosen in the filter: { value, label }
    return String(value.label || value.value || "");
  }
  if (field && (field.type === "Date" || field.type === "DateOnly") && dayjs(value).isValid()) {
    return dayjs(value).format(field.type === "Date" && !isDay(value) ? t("DD MMM YYYY, HH:mm") : t("DD MMM YYYY"));
  }
  return String(value);
};

const FilterChips = ({ modelSlug, filters, onChange }) => {
  const applied = cleanFilters(filters || { operator: "and", list: [] });
  if (!applied.list.length) {
    return null;
  }
  const fields = cacheHelper.getModelKeys(modelSlug);

  const lineText = (line) => {
    if (line.type === "group") {
      return `(${line.list.map(lineText).join(` ${t(line.operator)} `)})`;
    }
    const parts = [modelsUtils.getFieldLabel(modelSlug, line.field), operatorLabel(line.operator)];
    if (operatorNeedsValue(line.operator)) {
      parts.push(valueText(fields.find((field) => field.path === line.field), line.value, line.operator));
    }
    return parts.join(" ");
  };

  const remove = (index) => onChange({ ...applied, list: applied.list.filter((line, key) => key !== index) });

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-0 border-b border-solid border-border px-5 py-1.5">
      {applied.list.map((line, index) => (
        <span key={index} className="inline-flex items-center gap-1.5">
          {index > 0 && <span className="text-xs text-muted">{t(applied.operator)}</span>}
          <span className="inline-flex h-6 max-w-[520px] items-center gap-1 rounded border border-solid border-border bg-fill ps-2 pe-0.5 text-xs text-foreground">
            <bdi className="truncate">{lineText(line)}</bdi>
            <button
              type="button"
              aria-label={t("Remove the filter")}
              onClick={() => remove(index)}
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted hover:bg-background hover:text-foreground"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        </span>
      ))}
      {applied.list.length > 1 && (
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...applied, list: [] })}>
          {t("Clear all")}
        </Button>
      )}
    </div>
  );
};

export default FilterChips;
