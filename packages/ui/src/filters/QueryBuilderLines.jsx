import React from "react";
import _ from "lodash";
import {
  Braces,
  Calendar,
  CaseSensitive,
  FolderPlus,
  Hash,
  KeyRound,
  Link2,
  List,
  Plus,
  ToggleLeft,
  X,
} from "lucide-react";
import { Button, CreatableSelect, Input, NativeSelect, Select, cn } from "@/ui";

import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import DateTimeInput from "../forms/DateTimeInput";
import DateRangeInput from "../forms/DateRangeInput";
import dayjs from "../helpers/dates";
import RefSelect from "../forms/RefSelect";
import { t, msg } from "@/i18n";

// Lines of a filter: "Where <field> <operator> <value>", joined by and / or, with nested groups (2 levels)
// data: { operator: "and" | "or", list: [{ field, operator, value } | { type: "group", operator, list }] }

// The labels are translated when the operators are shown (see operatorOption)
const operatorList = _.keyBy(
  [
    { value: "is", label: msg("is"), needValueField: true },
    { value: "is_not", label: msg("is not"), needValueField: true },
    // Several values at once: its value is a list
    { value: "is_one_of", label: msg("is one of"), needValueField: true },
    // Two bounds, both included: its value is [from, to]
    { value: "is_between", label: msg("is between"), needValueField: true },

    { value: "is_present", label: msg("is present"), needValueField: false },
    { value: "is_blank", label: msg("is blank"), needValueField: false },

    { value: "starts_with", label: msg("starts with"), needValueField: true },
    { value: "ends_with", label: msg("ends with"), needValueField: true },
    { value: "contains", label: msg("contains"), needValueField: true },
    { value: "not_contains", label: msg("not contains"), needValueField: true },

    { value: "is_true", label: msg("is true"), needValueField: false },
    { value: "is_false", label: msg("is false"), needValueField: false },

    { value: "is_greater_than", label: msg("is greater than"), needValueField: true },
    { value: "is_less_than", label: msg("is less than"), needValueField: true },

    { value: "is_before", label: msg("is before"), needValueField: true },
    { value: "is_after", label: msg("is after"), needValueField: true },
    { value: "is_today", label: msg("is today"), needValueField: false },
    { value: "was_yesterday", label: msg("was yesterday"), needValueField: false },
    { value: "is_in_last_7_days", label: msg("is in the last 7 days"), needValueField: false },
    { value: "is_in_last_30_days", label: msg("is in the last 30 days"), needValueField: false },
    { value: "is_in_current_week", label: msg("is this week"), needValueField: false },
    { value: "is_in_current_month", label: msg("is this month"), needValueField: false },
    { value: "is_in_current_year", label: msg("is this year"), needValueField: false },
    { value: "was_in_previous_week", label: msg("was in previous week"), needValueField: false },
    { value: "was_in_previous_month", label: msg("was in previous month"), needValueField: false },
    { value: "was_in_previous_year", label: msg("was in previous year"), needValueField: false },
  ],
  "value"
);

const getValue = (value) => (value ? { label: value, value } : null);
// An operator as an option of the select, its label in the language of the interface
const operatorOption = (operator) => ({ ...operator, label: t(operator.label) });
const getOperatorValue = (value) => (operatorList[value] ? operatorOption(operatorList[value]) : getValue(value));
const doesOperatorNeedValueField = (operator) =>
  !!operatorList[operator] && operatorList[operator].needValueField === true;

// For the chips of the applied filters (FilterChips)
export const operatorLabel = (operator) => (operatorList[operator] ? t(operatorList[operator].label) : operator);
export const operatorNeedsValue = (operator) => doesOperatorNeedValueField(operator);

// A filter is applied once it has a field, an operator and, when the operator needs one, a value
const hasValue = (value) =>
  Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== "";
// "is between" needs its two bounds
const hasBounds = (value) => Array.isArray(value) && value.length === 2 && value.every((bound) => hasValue(bound));
const isComplete = (line) => {
  if (!line.field || !line.operator) {
    return false;
  }
  if (line.operator === "is_between") {
    return hasBounds(line.value);
  }
  return !doesOperatorNeedValueField(line.operator) || hasValue(line.value);
};

// A day as the filters send it ("2026-12-05"): the day the user picked, whatever the time zone
const toDay = (date) => (date ? dayjs(date).format("YYYY-MM-DD") : "");

// The filters to apply: the incomplete lines and the groups left empty are dropped
export const cleanFilters = (data) => ({
  ...data,
  list: (data.list || [])
    .map((line) => (line.type === "group" ? cleanFilters(line) : line))
    .filter((line) => (line.type === "group" ? line.list.length > 0 : isComplete(line))),
});

// Number of complete filters, and of the started ones that are not (a field chosen, the value missing)
export const countFilters = (data) =>
  (data.list || []).reduce(
    (count, line) => {
      if (line.type === "group") {
        const group = countFilters(line);
        return { complete: count.complete + group.complete, incomplete: count.incomplete + group.incomplete };
      }
      if (isComplete(line)) {
        return { ...count, complete: count.complete + 1 };
      }
      return line.field ? { ...count, incomplete: count.incomplete + 1 } : count;
    },
    { complete: 0, incomplete: 0 }
  );

// Icon of a field in the list of fields, by type
const getFieldIcon = (field) => {
  if (!field) {
    return Braces;
  }
  if (field.ref) {
    return Link2;
  }
  if (field.type?.toLowerCase() === "objectid") {
    return KeyRound;
  }
  if (field.type === "String") {
    return field.enum ? List : CaseSensitive;
  }
  return { Number: Hash, Boolean: ToggleLeft, Date: Calendar, DateOnly: Calendar }[field.type] || Braces;
};

const formatFieldOption = ({ label, icon: Icon }) => (
  <span className="flex min-w-0 items-center gap-2">
    {Icon && <Icon className="size-3.5 shrink-0 text-muted" aria-hidden="true" />}
    <span className="truncate">{label}</span>
  </span>
);

// Operators available for a field, by type
const getOperators = (currentField) => {
  if (!currentField) {
    return [];
  }
  if (currentField.type?.toLowerCase() === "objectid") {
    return [operatorList.is, operatorList.is_not];
  } else if (currentField.type === "String" && currentField.enum) {
    return [
      operatorList.is,
      operatorList.is_not,
      operatorList.is_one_of,
      operatorList.is_present,
      operatorList.is_blank,
    ];
  } else if (currentField.type === "String") {
    return [
      operatorList.is,
      operatorList.is_not,
      operatorList.is_one_of,
      operatorList.starts_with,
      operatorList.ends_with,
      operatorList.contains,
      operatorList.not_contains,
      operatorList.is_present,
      operatorList.is_blank,
    ];
  } else if (currentField.type === "Boolean") {
    return [operatorList.is_true, operatorList.is_false];
  } else if (currentField.type === "Number") {
    return [
      operatorList.is,
      operatorList.is_not,
      operatorList.is_one_of,
      operatorList.is_between,
      operatorList.is_greater_than,
      operatorList.is_less_than,
      operatorList.is_present,
      operatorList.is_blank,
    ];
  } else if (currentField.type === "Date" || currentField.type === "DateOnly") {
    return [
      operatorList.is,
      operatorList.is_not,
      operatorList.is_between,
      operatorList.is_before,
      operatorList.is_after,
      operatorList.is_today,
      operatorList.was_yesterday,
      operatorList.is_in_last_7_days,
      operatorList.is_in_last_30_days,
      operatorList.is_in_current_week,
      operatorList.is_in_current_month,
      operatorList.is_in_current_year,
      operatorList.was_in_previous_week,
      operatorList.was_in_previous_month,
      operatorList.was_in_previous_year,
      operatorList.is_present,
      operatorList.is_blank,
    ];
  }
  return [];
};

// A line: and / or, the filter (or the group), the remove button. Under 640 px the and / or goes above the filter,
// which takes the whole width (the groups would be too narrow otherwise)
const LineLayout = ({ join, remove, children }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_1.5rem] items-start gap-x-2 gap-y-1 sm:grid-cols-[4rem_minmax(0,1fr)_1.5rem]">
    <div className="col-start-1 row-start-1 flex items-center sm:h-8">{join}</div>
    <div className="col-span-2 row-start-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">{children}</div>
    <div className="col-start-2 row-start-1 flex items-center justify-center max-sm:h-7 sm:col-start-3 sm:h-8">
      {remove}
    </div>
  </div>
);

// Controlled: data comes from the parent (FiltersModal, or the parent group), onChange(data) gives it back
// focusFirst: the field of the first line takes the focus (a group just added)
const QueryBuilderLines = ({ modelSlug, data, onChange, level = 1, focusFirst = false }) => {
  const isChild = level > 1;
  // Without the masked fields: the server refuses a filter on them
  const modelFields = React.useMemo(
    () => cacheHelper.getModelKeys(modelSlug).filter((field) => modelsUtils.isQueryableField(modelSlug, field.path)),
    [modelSlug]
  );
  const selectFields = React.useMemo(
    () =>
      modelFields.map((field) => ({
        value: field.path,
        label: modelsUtils.getFieldLabel(modelSlug, field.path),
        icon: getFieldIcon(field),
      })),
    [modelFields, modelSlug]
  );
  const getField = (path) => modelFields.find((f) => f.path === path);

  // Line whose next control takes the focus: the field of an added line, the value of a line whose field changed
  const [focus, setFocus] = React.useState(focusFirst ? { key: 0, on: "field" } : null);

  const setList = (list) => onChange({ ...data, list });
  const updateLine = (key, changes) =>
    setList(data.list.map((line, k) => (k === key ? { ...line, ...changes } : line)));

  // A new field or operator resets the value; a new field selects its first operator
  const changeField = (key, field) => {
    const operators = getOperators(getField(field));
    updateLine(key, { field, value: "", ...(operators.length ? { operator: operators[0].value } : {}) });
    setFocus({ key, on: "value" });
  };

  const updateGroup = (key, group) => setList(data.list.map((line, k) => (k === key ? group : line)));

  // The first line of the filters stays (emptied instead), a group keeps at least one line
  const canRemove = data.list.length > 1 || (!isChild && (data.list[0].type === "group" || !!data.list[0].field));
  const removeLine = (key) => setList(data.list.length > 1 ? data.list.filter((line, k) => k !== key) : [{}]);

  const add = (line) => () => {
    setFocus({ key: data.list.length, on: "field" });
    setList([...data.list, line]);
  };

  const valueField = (line, key) => {
    const currentField = getField(line.field);
    if (!currentField || !doesOperatorNeedValueField(line.operator)) {
      return null;
    }

    const autoFocus = focus?.key === key && focus.on === "value";

    const isDate = currentField.type === "Date" || currentField.type === "DateOnly";

    // "is between": two bounds, both included. Dates are days (the whole day on a date and time field),
    // picked in one calendar; numbers are typed in two inputs
    if (line.operator === "is_between" && isDate) {
      // One field for the two days: the calendar closes once both are clicked
      return (
        <DateRangeInput
          value={Array.isArray(line.value) ? line.value : null}
          // A time only makes sense on a date and time field
          allowTime={currentField.type === "Date"}
          onChange={(range) => updateLine(key, { value: range })}
          autoFocus={autoFocus}
        />
      );
    }
    if (line.operator === "is_between") {
      const bounds = Array.isArray(line.value) ? line.value : ["", ""];
      const setBound = (index, bound) => updateLine(key, { value: index === 0 ? [bound, bounds[1] ?? ""] : [bounds[0] ?? "", bound] });
      const input = (index) => (
        <Input
          type="number"
          step="any"
          name={index === 0 ? "from" : "to"}
          value={bounds[index] ?? ""}
          onChange={(e) => setBound(index, e.target.value)}
          placeholder={t("Enter a number")}
          autoFocus={index === 0 && autoFocus}
        />
      );
      return (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{input(0)}</div>
          <span className="text-sm text-muted">{t("and")}</span>
          <div className="min-w-0 flex-1">{input(1)}</div>
        </div>
      );
    }

    // "is one of": several values, picked in the list of an enum or typed one by one
    if (line.operator === "is_one_of") {
      const values = Array.isArray(line.value) ? line.value : [];
      const selected = values.map((value) => ({ value, label: String(value) }));
      const onValues = (options) => updateLine(key, { value: (options || []).map((option) => option.value) });
      if (currentField.enum) {
        return (
          <Select
            isMulti
            name="value"
            options={currentField.enum.map((value) => ({ value, label: value }))}
            value={selected}
            onChange={onValues}
            placeholder={t("Select one or several values…")}
            autoFocus={autoFocus}
            openMenuOnFocus={autoFocus}
          />
        );
      }
      return (
        <CreatableSelect
          isMulti
          name="value"
          value={selected}
          onChange={onValues}
          placeholder={t("Type a value and press Enter…")}
          formatCreateLabel={(input) => t("Add “{value}”", { value: input })}
          noOptionsMessage={() => t("Type a value and press Enter")}
          autoFocus={autoFocus}
        />
      );
    }
    const modelRefSlug = currentField.ref ? utils.getModelSlug(currentField.ref) : null;

    // refPath fields are not managed yet
    if (modelRefSlug) {
      return (
        <RefSelect
          value={line.value || null}
          name="value"
          model={modelRefSlug}
          onChange={(value) => updateLine(key, { value })}
        />
      );
    } else if (currentField.type === "String" && currentField.enum) {
      return (
        <Select
          options={currentField.enum.map((value) => ({ value, label: value }))}
          value={getValue(line.value)}
          name="value"
          onChange={(option) => updateLine(key, { value: option.value })}
          placeholder={t("Select a value")}
          autoFocus={autoFocus}
          openMenuOnFocus={autoFocus}
        />
      );
    } else if (currentField.type === "String" || currentField.type?.toLowerCase() === "objectid") {
      return (
        <Input
          name="value"
          value={line.value || ""}
          onChange={(e) => updateLine(key, { value: e.target.value })}
          placeholder={t("Enter a value")}
          autoComplete="off"
          autoFocus={autoFocus}
        />
      );
    } else if (currentField.type === "Number") {
      return (
        <Input
          type="number"
          step="any"
          name="value"
          value={line.value ?? ""}
          onChange={(e) => updateLine(key, { value: e.target.value })}
          placeholder={t("Enter a number")}
          autoFocus={autoFocus}
        />
      );
    } else if (currentField.type === "Date" || currentField.type === "DateOnly") {
      return (
        // "is" and "is not" are about a day, also on a date and time field (the whole day); "is before"
        // and "is after" take a time there. A day is sent as "2026-12-05", not as an instant of the browser.
        <DateTimeInput
          value={line.value || null}
          withTime={currentField.type === "Date" && !["is", "is_not"].includes(line.operator)}
          onChange={(date) =>
            updateLine(key, {
              value: currentField.type === "DateOnly" || ["is", "is_not"].includes(line.operator) ? toDay(date) : date,
            })
          }
          autoFocus={autoFocus}
        />
      );
    }
    return null;
  };

  // "Where" on the first line, the and / or choice on the second (shared by the lines of the group), then a reminder
  const joinLabel = (key) => {
    if (key === 0) {
      return <span className="text-sm text-muted">{t("Where")}</span>;
    }
    if (key === 1) {
      return (
        <NativeSelect
          aria-label={t("Combine the filters with")}
          value={data.operator}
          onChange={(e) => onChange({ ...data, operator: e.target.value })}
          className="[&>select]:h-7 [&>select]:text-sm"
        >
          <option value="and">{t("and")}</option>
          <option value="or">{t("or")}</option>
        </NativeSelect>
      );
    }
    return <span className="ps-[9px] text-sm text-muted">{data.operator === "or" ? t("or") : t("and")}</span>;
  };

  const removeButton = (key, label) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => removeLine(key)}
      className="inline-flex size-6 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-muted hover:bg-fill hover:text-foreground"
    >
      <X className="size-3.5" aria-hidden="true" />
    </button>
  );

  const queryLine = (line, key) => {
    if (line.type === "group") {
      return (
        <LineLayout key={key} join={joinLabel(key)} remove={removeButton(key, t("Remove the group"))}>
          <div className="rounded-lg border border-solid border-border bg-sidebar p-2 sm:p-3">
            <QueryBuilderLines
              modelSlug={modelSlug}
              data={line}
              onChange={(group) => updateGroup(key, group)}
              level={level + 1}
              focusFirst={focus?.key === key && focus.on === "field"}
            />
          </div>
        </LineLayout>
      );
    }

    const showValue = !!line.field && doesOperatorNeedValueField(line.operator);
    const fieldAutoFocus = focus?.key === key && focus.on === "field";

    // Field, operator and value on one row; under 768 px the operator and the value go under the field
    return (
      <LineLayout key={key} join={joinLabel(key)} remove={canRemove && removeButton(key, t("Remove the filter"))}>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="col-span-2 md:col-span-1">
            <Select
              options={selectFields}
              value={selectFields.find((f) => f.value === line.field) || getValue(line.field)}
              name="field"
              onChange={(option) => changeField(key, option.value)}
              placeholder={t("Select a field")}
              formatOptionLabel={formatFieldOption}
              autoFocus={fieldAutoFocus}
              openMenuOnFocus={fieldAutoFocus}
            />
          </div>
          {!!line.field && (
            <div className={cn(!showValue && "col-span-2 md:col-span-1")}>
              <Select
                options={getOperators(getField(line.field)).map(operatorOption)}
                value={getOperatorValue(line.operator)}
                name="operator"
                onChange={(option) => {
                  updateLine(key, { operator: option.value, value: "" });
                  setFocus({ key, on: "value" });
                }}
                placeholder={t("Operator")}
              />
            </div>
          )}
          {showValue && (
            <div
              key={`${line.field}-${line.operator}`}
              // The two bounds of "is between" take a row of their own: two dates do not fit beside the operator
              className={cn(line.operator === "is_between" && "col-span-2 md:col-span-3")}
            >
              {valueField(line, key)}
            </div>
          )}
        </div>
      </LineLayout>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {data.list.map(queryLine)}
      <div className="flex flex-wrap items-center gap-1 sm:ps-[72px]">
        <Button variant="ghost" size="sm" onClick={add({})}>
          <Plus aria-hidden="true" />
          {t("Add filter")}
        </Button>
        {level <= 2 && (
          <Button variant="ghost" size="sm" onClick={add({ type: "group", operator: "and", list: [{}] })}>
            <FolderPlus aria-hidden="true" />
            {t("Add group")}
          </Button>
        )}
      </div>
    </div>
  );
};

export default QueryBuilderLines;
