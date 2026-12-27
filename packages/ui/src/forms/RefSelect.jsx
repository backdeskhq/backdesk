import React from "react";
import { AsyncSelect } from "@/ui";

import modelsUtils from "../helpers/models";

// Item of another model, searched while typing; value / onChange use { value, label } options
const RefSelect = ({ name, value, model, onChange, placeholder = "Type to search…" }) => {
  const [current, setCurrent] = React.useState(value);

  React.useEffect(() => setCurrent(value), [value && value.value]);

  if (!model) {
    return <span className="text-xs text-danger-text">Unknown referenced model</span>;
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
      placeholder={placeholder}
      noOptionsMessage={({ inputValue }) => (inputValue ? "No match" : "Type to search")}
    />
  );
};

export default RefSelect;
