import React from "react";
import { Button, Checkbox, SegmentedControl } from "@/ui";
import { t } from "@/i18n";

import { Modal, Spacer } from "../modals/Modal";

// Scope of an operation of a role on a model: all the fields / actions / segments, or only some of them
// itemsList: [{ value, label }]; applyFn(selectValue: "all" | "selected", selectedItems)
const OperationScopeModal = ({ title, itemsList, selectValue, selectedItems, applyFn, closeFn }) => {
  const [mode, setMode] = React.useState(selectValue || "all");
  const [selected, setSelected] = React.useState(selectedItems || []);

  const apply = (event) => {
    event.preventDefault();
    // Only keep the items that still exist
    const values = itemsList.map((item) => item.value);
    applyFn(
      mode,
      selected.filter((item) => values.includes(item))
    );
  };

  const toggle = (value) =>
    setSelected(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <Modal
      title={title || t("Operation settings")}
      onClose={closeFn}
      onSubmit={apply}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          <Button type="submit" variant="primary">
            {t("Apply")}
          </Button>
        </>
      }
    >
      <SegmentedControl
        aria-label={t("Scope")}
        className="mb-4"
        value={mode}
        onChange={setMode}
        options={[
          { value: "all", label: t("All") },
          { value: "selected", label: t("Only some of them") },
        ]}
      />
      {mode === "selected" &&
        (itemsList.length === 0 ? (
          <div className="pb-2 text-sm text-muted">{t("Nothing to select on this model.")}</div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 pb-2 max-sm:grid-cols-1">
            {itemsList.map((item) => (
              <label
                key={item.value}
                className="flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-foreground hover:bg-hover"
              >
                <Checkbox checked={selected.includes(item.value)} onCheckedChange={() => toggle(item.value)} />
                <span className="truncate">{item.label}</span>
              </label>
            ))}
          </div>
        ))}
    </Modal>
  );
};

export default OperationScopeModal;
