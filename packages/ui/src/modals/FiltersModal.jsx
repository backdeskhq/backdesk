import React from "react";
import { Button } from "@/ui";

import modelsUtils from "../helpers/models";
import QueryBuilderLines, { cleanFilters, countFilters } from "../filters/QueryBuilderLines";
import { Modal, Spacer } from "./Modal";
import { t, tn } from "@/i18n";

const emptyFilters = { operator: "and", list: [{}] };

// Filters of a list or of a dashboard widget; applyFn(filters) applies them and closes the modal
// Only the complete filters are applied: the ones without a value are dropped
const FiltersModal = ({ modelSlug, data, applyFn, closeFn }) => {
  const [filters, setFilters] = React.useState(data && data.list && data.list.length ? data : emptyFilters);
  const { complete, incomplete } = countFilters(filters);
  const canApply = !!applyFn && complete > 0;

  const apply = () => canApply && applyFn(cleanFilters(filters));

  const clearAll = () => {
    setFilters(emptyFilters);
    applyFn(emptyFilters);
  };

  // Ctrl / ⌘ + Enter applies the filters
  const onKeyDown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      apply();
    }
  };

  return (
    <Modal
      size="xl"
      title={t("Filters")}
      description={t("Only show the {name} that match these conditions.", {
        name: modelsUtils.getName(modelSlug, "plural"),
      })}
      onClose={closeFn}
      bodyClassName="pb-4"
      footer={
        <>
          {(complete > 0 || incomplete > 0) && <Button onClick={clearAll}>{t("Clear all")}</Button>}
          {incomplete > 0 && (
            <span className="text-xs text-muted max-sm:hidden">
              {tn(
                "{count} filter without a value won’t be applied",
                "{count} filters without a value won’t be applied",
                incomplete
              )}
            </span>
          )}
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          {!!applyFn && (
            <Button variant="primary" onClick={apply} disabled={!canApply}>
              {complete > 0 ? tn("Apply {count} filter", "Apply {count} filters", complete) : t("Apply")}
            </Button>
          )}
        </>
      }
    >
      <div onKeyDown={onKeyDown}>
        <QueryBuilderLines modelSlug={modelSlug} data={filters} onChange={setFilters} />
      </div>
    </Modal>
  );
};

export default FiltersModal;
