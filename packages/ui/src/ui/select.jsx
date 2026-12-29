import React from "react";
import ReactSelect, { components } from "react-select";
import ReactAsyncSelect from "react-select/async";
import ReactCreatableSelect from "react-select/creatable";
import { ChevronDown } from "lucide-react";
import { InDialogContext } from "./dialog";
import { t } from "../i18n";

// Searchable select of the design system (react-select 5, styled with the design tokens)
// <Select options={[{ value, label }]} value={option} onChange={option => …} />
const token = (name, alpha = 1) => `rgb(var(--am-${name}) / ${alpha})`;

const styles = {
  control: (base, state) => ({
    ...base,
    fontSize: 13,
    minHeight: 32,
    borderRadius: 6,
    borderColor: state.isFocused ? token("primary") : token("border-strong"),
    boxShadow: state.isFocused ? `0 0 0 3px ${token("primary", 0.15)}` : "none",
    backgroundColor: state.isDisabled ? token("sidebar") : token("background"),
    cursor: "pointer",
    "&:hover": { borderColor: state.isFocused ? token("primary") : token("border-strong") },
  }),
  valueContainer: (base) => ({ ...base, padding: "2px 8px" }),
  input: (base) => ({ ...base, margin: 0, padding: 0, color: token("foreground") }),
  singleValue: (base) => ({ ...base, color: token("foreground") }),
  placeholder: (base) => ({ ...base, color: token("muted") }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base) => ({ ...base, padding: "0 8px", color: token("muted") }),
  menuPortal: (base) => ({ ...base, zIndex: 1600 }),
  menu: (base) => ({
    ...base,
    zIndex: 1600,
    marginTop: 4,
    borderRadius: 8,
    border: `1px solid ${token("border-strong")}`,
    boxShadow: "var(--am-shadow-popover)",
    backgroundColor: token("background"),
    overflow: "hidden",
  }),
  menuList: (base) => ({ ...base, padding: 4 }),
  option: (base, state) => ({
    ...base,
    borderRadius: 5,
    padding: "5px 8px",
    cursor: "pointer",
    color: token("foreground"),
    fontWeight: state.isSelected ? 500 : 400,
    backgroundColor: state.isFocused ? token("fill") : "transparent",
    "&:active": { backgroundColor: token("active") },
  }),
  noOptionsMessage: (base) => ({ ...base, color: token("muted") }),
  multiValue: (base) => ({ ...base, borderRadius: 4, backgroundColor: token("fill") }),
  multiValueLabel: (base) => ({ ...base, color: token("foreground") }),
  multiValueRemove: (base) => ({
    ...base,
    color: token("muted"),
    "&:hover": { color: token("danger-text"), backgroundColor: token("active") },
  }),
};

const DropdownIndicator = (props) => (
  <components.DropdownIndicator {...props}>
    <ChevronDown size={14} aria-hidden="true" />
  </components.DropdownIndicator>
);

// In a dialog the menu stays in it (fixed position, so it is not cut by the scrolling body), elsewhere it is
// rendered in document.body
const useMenuProps = () => {
  const inDialog = React.useContext(InDialogContext);
  return inDialog ? { menuPosition: "fixed" } : { menuPortalTarget: document.body };
};

const makeSelect = (Component, defaults = {}) =>
  React.forwardRef(function StyledSelect({ styles: customStyles, ...props }, ref) {
    return (
      <Component
        ref={ref}
        isClearable={false}
        {...useMenuProps()}
        menuPlacement="auto"
        classNamePrefix="am-select"
        // The texts react-select writes itself, a screen can still give its own
        placeholder={t("Select...")}
        noOptionsMessage={() => t("No options")}
        loadingMessage={() => t("Loading...")}
        formatCreateLabel={(input) => t("Create \"{value}\"", { value: input })}
        {...defaults}
        {...props}
        styles={{ ...styles, ...customStyles }}
        components={{ DropdownIndicator, ...defaults.components, ...props.components }}
        theme={(theme) => ({ ...theme, colors: { ...theme.colors, primary: token("primary") } })}
      />
    );
  });

// No dropdown arrow when the options come from the search
const NoIndicator = () => null;

// Options loaded while typing: <AsyncSelect loadOptions={(input, callback) => …} />
export const AsyncSelect = makeSelect(ReactAsyncSelect, { components: { DropdownIndicator: NoIndicator } });
AsyncSelect.displayName = "AsyncSelect";

// Free values (tags): <CreatableSelect isMulti … />
export const CreatableSelect = makeSelect(ReactCreatableSelect);
CreatableSelect.displayName = "CreatableSelect";

export const Select = makeSelect(ReactSelect);
Select.displayName = "Select";
