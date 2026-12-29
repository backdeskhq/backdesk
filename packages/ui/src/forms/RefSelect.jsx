import React from "react";
import { AsyncSelect } from "@/ui";

import modelsUtils from "../helpers/models";
import { t } from "@/i18n";

// Item of another model, searched while typing; value / onChange use { value, label } options
const RefSelect = ({ name, value, model, onChange, placeholder }) => {
  const [current, setCurrent] = React.useState(value);

  React.useEffect(() => setCurrent(value), [value && value.value]);

  if (!model) {
    return <span className="text-xs text-danger-text">{t("Unknown referenced model")}</span>;
  }

  const loadOptions = (input, callback) => {
    if (!input) {
      return callback([]);
    }
    modelsUtils
      .getAutocomplete(model, input)
      .then(({ data }) => callback(data))
      .catch(() => callback([]));
  };

  return (
    <AsyncSelect
      name={name}
      value={current}
      loadOptions={loadOptions}
      onChange={(option, element) => {
        setCurrent(option);
        onChange(option, element);
      }}
      placeholder={placeholder || t("Type to search…")}
      noOptionsMessage={({ inputValue }) => (inputValue ? t("No match") : t("Type to search"))}
    />
  );
};

export default RefSelect;
