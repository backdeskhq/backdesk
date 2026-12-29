import React from "react";
import _ from "lodash";
import { Checkbox, CreatableSelect, Input, Select, Textarea } from "@/ui";

import utils from "../helpers/utils";
import modelsUtils from "../helpers/models";
import DateTimeInput from "./DateTimeInput";
import RefSelect from "./RefSelect";
import { t } from "@/i18n";

// Editor of a field of an item (item page in edition mode, creation of an item)
// props: data (the item), attr (field path), modelConfig, handleChange(attr, value)

// JSON (Mixed, arrays of objects): Monaco editor, loaded with the first JSON field shown
const LazyJsonEditor = React.lazy(() => import("./JsonEditor"));
const JsonEditor = (props) => (
  <React.Suspense
    fallback={<div className="h-[242px] animate-pulse rounded border border-solid border-border bg-fill" />}
  >
    <LazyJsonEditor {...props} />
  </React.Suspense>
);

const FieldEditor = (props) => {
  const dbNativeIds = [modelsUtils.getDbNativeId()];
  const { data, attr, modelConfig } = props;

  if (!data || !attr || !modelConfig) {
    return <span className="text-xs text-danger-text">{t("Invalid field")}</span>;
  }

  const fieldProperties = modelConfig.properties.find((prop) => prop.path === attr);
  if (!fieldProperties) {
    return <span className="text-xs text-muted">{t("Unmanaged field: {field}", { field: attr })}</span>;
  }

  const isRef = !!(fieldProperties.ref || fieldProperties.refPath);
  const value = _.get(data, attr);
  const type = fieldProperties.type || "";
  // `display_type` of the field in the modelSettings option ("tags", "text"…)
  const fieldSettings = (modelConfig.fields || []).find((field) => field.name === attr);
  const displayType = fieldSettings ? fieldSettings.display_type : null;

  // Ids are not editable
  if (dbNativeIds.includes(attr)) {
    return <span className="font-mono text-xs text-muted">{value || "—"}</span>;
  }

  const handleText = (event) => {
    const finalData = isRef ? { type: "ref", id: event.target.value, label: event.target.value } : event.target.value;
    props.handleChange(attr, finalData);
  };

  const handleSelect = (option) => {
    let finalData = option ? option.value : null;
    if (isRef) {
      finalData = { type: "ref", id: option.value, label: option.label };
    } else if (type.includes("Array")) {
      finalData = option && option.length ? option.map((item) => item.value) : [];
    }
    props.handleChange(attr, finalData);
  };

  // References ------------------------------------------------------------------------
  if (isRef) {
    let modelRef = fieldProperties.ref || "";
    // refPath: the referenced model depends on another field
    if (!modelRef && fieldProperties.refPath && data[fieldProperties.refPath]) {
      modelRef = data[fieldProperties.refPath];
    }
    const modelSlug = utils.getModelSlug(modelRef);
    if (modelSlug) {
      // null is an object: make sure there is an id
      const formattedValue = _.isObject(value) && value.id ? { value: value.id, label: value.label } : null;
      return <RefSelect name={attr} value={formattedValue} model={modelSlug} onChange={handleSelect} />;
    }
    return <Input name={attr} value={value ? value.id || value : ""} onChange={handleText} />;
  }

  if (type.toLowerCase() === "objectid") {
    return <Input name={attr} value={value || ""} onChange={handleText} className="font-mono text-xs" />;
  }

  // Strings ---------------------------------------------------------------------------
  if (type === "String") {
    if (fieldProperties.enum) {
      const options = fieldProperties.enum.map((e) => ({ value: e, label: e }));
      return (
        <Select
          name={attr}
          options={options}
          value={value ? { value, label: value } : null}
          onChange={handleSelect}
          placeholder={t("Select a value…")}
        />
      );
    }
    const text = value || "";
    // A long text: a TEXT column, a field declared `display_type: 'text'`, or a value that is already long
    return fieldProperties.multiline || displayType === "text" || text.length > 100 ? (
      <Textarea name={attr} value={text} onChange={handleText} rows={5} />
    ) : (
      <Input name={attr} value={text} onChange={handleText} />
    );
  }

  if (type === "Boolean") {
    return (
      <label className="inline-flex h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
        <Checkbox checked={!!value} onCheckedChange={() => props.handleChange(attr, !value)} />
        {value ? t("Yes") : t("No")}
      </label>
    );
  }

  if (type === "Date" || type === "DateOnly") {
    return (
      <DateTimeInput
        name={attr}
        value={value || null}
        withTime={type === "Date"}
        onChange={(date) => props.handleChange(attr, date)}
      />
    );
  }

  if (type === "Number") {
    return <Input type="number" name={attr} value={value ?? ""} onChange={handleText} step="any" />;
  }

  // A time of the day ("09:30:00")
  if (type === "Time") {
    return <Input type="time" step="1" name={attr} value={value || ""} onChange={handleText} />;
  }

  // A list of texts kept in a JSON column (`display_type: 'tags'`): labels, like an array of strings
  if (displayType === "tags" && type !== "ArrayOfString" && (value === null || value === undefined || Array.isArray(value))) {
    return (
      <CreatableSelect
        name={attr}
        isMulti
        value={(value || []).map((item) => ({ value: item, label: String(item) }))}
        onChange={(options) => props.handleChange(attr, (options || []).map((option) => option.value))}
        placeholder={t("Type a value and press Enter…")}
        formatCreateLabel={(input) => t("Add “{value}”", { value: input })}
        noOptionsMessage={() => t("Type a value and press Enter")}
      />
    );
  }

  // Arrays of strings: labels ----------------------------------------------------------
  if (type === "ArrayOfString") {
    const formattedValue =
      value && value.length
        ? value.map((item) => (typeof item !== "object" ? { value: item, label: item } : item))
        : null;
    if (fieldProperties.enum) {
      return (
        <Select
          name={attr}
          isMulti
          options={fieldProperties.enum.map((e) => ({ value: e, label: e }))}
          value={formattedValue}
          onChange={handleSelect}
          placeholder={t("Select one or several values…")}
        />
      );
    }
    return (
      <CreatableSelect
        name={attr}
        isMulti
        value={formattedValue}
        onChange={handleSelect}
        placeholder={t("Type a value and press Enter…")}
        formatCreateLabel={(input) => t("Add “{value}”", { value: input })}
        noOptionsMessage={() => t("Type a value and press Enter")}
      />
    );
  }

  // JSON -------------------------------------------------------------------------------
  if (type.startsWith("Array")) {
    return <JsonEditor value={value || []} onChange={(json) => props.handleChange(attr, json)} />;
  }
  // Mixed and Map (Mongoose), JSON and JSONB (Sequelize): any JSON value, an array included
  if (type.startsWith("Mixed") || ["JSON", "Map", "Object", "Embedded"].includes(type)) {
    return <JsonEditor value={value ?? {}} onChange={(json) => props.handleChange(attr, json)} />;
  }

  return (
    <span className="text-xs text-muted">
      {t("Unmanaged field: {field} ({type})", { field: attr, type })}
    </span>
  );
};

export default FieldEditor;
