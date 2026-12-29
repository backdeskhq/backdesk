import { useNavigate } from "react-router";
import _ from "lodash";
import { ArrowDown, ArrowUp, FilterX, SearchX, Inbox } from "lucide-react";
import { Button, Checkbox, Tooltip, cn } from "@/ui";

import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import FieldValue from "./FieldValue";
import { EmptyState } from "../layout/EmptyState";
import { appHref } from "../helpers/runtime";
import { t } from "@/i18n";

// Table of a data list

const ActionElement = ({ action, execAction, executingAction, ongoingCustomAction, itemId }) => {
  if (!action) {
    return null;
  }
  const isLoading =
    executingAction && ongoingCustomAction?.code === action.code && ongoingCustomAction?.ids.includes(itemId);
  const configured = action.inline_conf?.variant;
  const variant =
    !configured || configured === "primary" ? "primary" : configured === "warning" ? "danger" : "secondary";
  return (
    <Button variant={variant} size="sm" disabled={isLoading} onClick={(e) => execAction(e, action.code, itemId)}>
      {isLoading ? "…" : action.inline_conf?.label || action.label}
    </Button>
  );
};

const headCell =
  "h-8 whitespace-nowrap border-0 border-b border-solid border-border bg-background px-3 py-0 text-start align-middle text-xs font-medium text-muted";
const bodyCell =
  "h-9 max-w-[320px] truncate whitespace-nowrap border-0 border-b border-solid border-fill px-3 align-middle";

const DataTable = (props) => {
  const navigate = useNavigate();

  const modelSetting = cacheHelper.getModelConfig(props.modelSlug);
  const modelInlineActions = _.keyBy(modelSetting.actions || [], "code");
  const modelIdField = modelsUtils.getModelIdField(props.modelSlug);
  const selectedCount = props.getSelectedCount() || 0;
  // Without the checkboxes (dashboard widget), the first column takes their left padding
  const selectable = props.selectable !== false;
  const edgeCell = (key) => cn(key === 0 && !selectable && "ps-5", key === columns.length - 1 && "pe-5");

  const getColumnLabel = ({ type, name }) => {
    if (type === "action") {
      const match = (modelSetting.actions || []).find((action) => action.code === name);
      return match ? match.inline_conf?.label || match.label : name;
    }
    return modelsUtils.getFieldLabel(props.modelSlug, name);
  };

  // Fields can be ['field1'] or [{ type: 'field', name: 'field1' }]
  const _listViewFields = props.customListFields || modelsUtils.getModelListViewFields(props.modelSlug);
  const columns = _listViewFields.map((field) =>
    typeof field === "string"
      ? { type: "field", attr: field, label: getColumnLabel({ type: "field", name: field }) }
      : { type: field.type, attr: field.name, label: getColumnLabel(field) }
  );

  // Simple fields only: nested paths and actions can't be sorted by the server
  const isSortable = (column) =>
    !!props.onSort &&
    column.type === "field" &&
    typeof column.attr === "string" &&
    !column.attr.includes(".") &&
    modelsUtils.isQueryableField(props.modelSlug, column.attr);

  const itemPath = (id) => modelsUtils.getModelItemPath(props.modelSlug, id, true, props.activeSegment);

  // Click on a row: open the item, or toggle it when a selection is in progress
  const onRowClick = (e, itemId, isChecked) => {
    if (e && (e.metaKey || e.ctrlKey || e.button === 1)) {
      window.open(appHref(itemPath(itemId)), "_blank");
      return;
    }
    if (selectedCount > 0) {
      props.handleCheckboxChange({ target: { checked: !isChecked } }, itemId);
      return;
    }
    navigate(itemPath(itemId));
  };

  const execAction = (e, code, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (props.initCustomAction) {
      props.initCustomAction(code, [id]);
    }
  };

  const hasData = props.data && props.data.length > 0;

  if (!props.loading && !hasData) {
    if (props.search) {
      return (
        <EmptyState
          icon={SearchX}
          title={t("No match for your search")}
          description={t("Nothing found for “{search}”", { search: props.search })}
        >
          {props.hasFilters && props.resetFilters && <Button onClick={props.resetFilters}>{t("Reset filters")}</Button>}
        </EmptyState>
      );
    }
    if (props.hasFilters) {
      return (
        <EmptyState
          icon={FilterX}
          title={t("No results match your filters")}
          description={t("Try to change or remove some filters.")}
        >
          {props.resetFilters && <Button onClick={props.resetFilters}>{t("Reset filters")}</Button>}
        </EmptyState>
      );
    }
    return (
      <EmptyState icon={Inbox} title={t("No data yet")} description={t("This model does not have any item yet.")} />
    );
  }

  const masterChecked =
    !hasData || props.loading || selectedCount === 0
      ? false
      : selectedCount === props.data.length
      ? true
      : "indeterminate";

  return (
    <table className="w-full border-separate border-spacing-0 text-sm tabular-nums">
      <thead>
        <tr>
          {selectable && (
            <th className={cn(headCell, "sticky start-0 top-0 z-20 w-10 ps-5 pe-1")}>
              {/* flex: centered in the cell, not sitting on the text baseline */}
              <Checkbox
                aria-label={t("Select all")}
                className="flex"
                checked={masterChecked}
                disabled={props.loading || !hasData}
                onCheckedChange={() => props.handleMasterCheckboxChange()}
              />
            </th>
          )}
          {columns.map((column, key) => {
            const sorted = props.order && props.order.field === column.attr;
            const SortIcon = sorted && props.order.direction === "asc" ? ArrowUp : ArrowDown;
            return (
              <th
                key={key}
                scope="col"
                aria-sort={sorted ? (props.order.direction === "asc" ? "ascending" : "descending") : undefined}
                className={cn(headCell, "sticky top-0 z-10", edgeCell(key))}
              >
                {isSortable(column) ? (
                  <Tooltip label={column.attr !== column.label ? column.attr : null}>
                    <button
                      type="button"
                      onClick={() => props.onSort(column.attr)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-sans text-xs font-medium hover:text-foreground",
                        sorted ? "text-foreground" : "text-muted"
                      )}
                    >
                      {column.label}
                      {sorted && <SortIcon className="size-3" strokeWidth={2.25} aria-hidden="true" />}
                    </button>
                  </Tooltip>
                ) : (
                  column.label
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {props.loading
          ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
              <tr key={row}>
                {selectable && <td className={cn(bodyCell, "sticky start-0 w-10 bg-background ps-5 pe-1")} />}
                {columns.map((column, key) => (
                  <td key={key} className={cn(bodyCell, edgeCell(key))}>
                    <div
                      className="h-2.5 w-24 animate-pulse rounded-sm bg-fill"
                      style={{ width: `${48 + ((row * 7 + key * 13) % 5) * 16}px` }}
                    />
                  </td>
                ))}
              </tr>
            ))
          : props.data.map((data, rowKey) => {
              const itemId = data[modelIdField];
              const isChecked = data.isChecked === true;
              let inlineActions = {};
              if (data._am_inline_actions?.length) {
                inlineActions = _.keyBy(
                  data._am_inline_actions
                    .filter((code) => modelInlineActions[code])
                    .map((code) => modelInlineActions[code]),
                  "code"
                );
              }
              return (
                <tr
                  key={rowKey}
                  className={cn("group cursor-pointer", isChecked ? "bg-primary-soft" : "hover:bg-hover")}
                  onClick={(e) => onRowClick(e, itemId, isChecked)}
                  onAuxClick={(e) => e.button === 1 && onRowClick(e, itemId, isChecked)}
                >
                  {selectable && (
                    <td
                      className={cn(
                        bodyCell,
                        "sticky start-0 w-10 ps-5 pe-1",
                        isChecked ? "bg-primary-soft" : "bg-background group-hover:bg-hover"
                      )}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        aria-label={t("Select row")}
                        className="flex"
                        checked={isChecked}
                        onCheckedChange={(checked) =>
                          props.handleCheckboxChange({ target: { checked: !!checked } }, itemId)
                        }
                      />
                    </td>
                  )}
                  {columns.map((column, key) => {
                    const isId = column.type === "field" && column.attr === modelIdField;
                    return (
                      <td
                        key={key}
                        className={cn(
                          bodyCell,
                          isId ? "font-mono text-xs text-muted" : "font-medium text-foreground",
                          edgeCell(key)
                        )}
                      >
                        {column.type === "field" ? (
                          <FieldValue data={data} attr={column.attr} modelConfig={modelSetting} concat={true} />
                        ) : (
                          <ActionElement
                            action={inlineActions[column.attr]}
                            execAction={execAction}
                            executingAction={props.executingAction}
                            ongoingCustomAction={props.ongoingCustomAction}
                            itemId={itemId}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
      </tbody>
    </table>
  );
};

export default DataTable;
