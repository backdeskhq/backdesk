import _ from "lodash";
import { Pencil } from "lucide-react";
import { Tooltip, cn } from "@/ui";
import { t } from "@/i18n";

import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import FieldValue from "./FieldValue";
import MaskedValue, { isMasked } from "./MaskedValue";
import FieldEditor from "../forms/FieldEditor";

// Fields of an item: one row per field, label on the left and value on the right.
// In edition mode, the editable fields show their editor.
const ItemFields = (props) => {
  const currentModelUI = cacheHelper.getModelUI(props.modelSlug);
  const itemViewFields = modelsUtils.getModelItemViewFields(props.modelSlug);
  const modelConfig = cacheHelper.getModelConfig(props.modelSlug);

  const isEditable = (attr) => {
    // Read-only and masked fields (`access` in the modelSettings option) are never edited
    if (!modelsUtils.isWritableField(props.modelSlug, attr)) {
      return false;
    }
    return currentModelUI.can_update.includes("*") || currentModelUI.can_update.includes(attr);
  };

  // JSON blocks have an inner padding: the label is aligned on their first line
  const isBlockValue = (attr) => {
    const value = _.get(props.itemData, attr);
    if (value === null || typeof value !== "object" || isMasked(value)) {
      return false;
    }
    if (Array.isArray(value)) {
      return !value.every((v) => typeof v === "string");
    }
    return !(value.id && value.label);
  };

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <dl className="m-0">
        {itemViewFields.map((attr) => {
          const label = modelsUtils.getFieldLabel(props.modelSlug, attr);
          const editable = isEditable(attr);
          // The id of the database is shown as text, even in edition mode
          const editing = props.startEdition && editable && attr !== modelsUtils.getDbNativeId();
          return (
            <div
              key={attr}
              className="group grid grid-cols-[180px_minmax(0,1fr)] items-start gap-4 border-0 border-b border-solid border-fill py-[9px] last:border-b-0 max-sm:grid-cols-1 max-sm:gap-1"
            >
              <dt
                className={cn(
                  "flex min-w-0 items-center gap-1.5 text-muted",
                  !editing && isBlockValue(attr) && "sm:pt-[11px]",
                  editing && "sm:pt-1.5"
                )}
              >
                <Tooltip label={label !== attr ? attr : null}>
                  <span className="truncate">{label}</span>
                </Tooltip>
                {editable && !props.startEdition && (
                  <Tooltip label={t("Edit")}>
                    <button
                      type="button"
                      aria-label={t("Edit {name}", { name: label })}
                      onClick={props.toggleEdition}
                      className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0 text-subtle opacity-0 hover:bg-fill hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <Pencil className="size-3" aria-hidden="true" />
                    </button>
                  </Tooltip>
                )}
              </dt>
              <dd className="m-0 min-w-0 font-medium text-foreground [overflow-wrap:anywhere]">
                {editing ? (
                  <div className="font-normal">
                    <FieldEditor
                      data={props.itemData}
                      attr={attr}
                      modelConfig={modelConfig}
                      handleChange={props.handleChangeGeneric}
                    />
                  </div>
                ) : isMasked(_.get(props.itemData, attr)) ? (
                  <MaskedValue
                    key={`${props.itemId}:${attr}`}
                    modelSlug={props.modelSlug}
                    itemId={props.itemId}
                    field={attr}
                    revealable={modelsUtils.getFieldAccess(props.modelSlug, attr) === "reveal"}
                  />
                ) : (
                  <FieldValue data={props.itemData} attr={attr} modelConfig={modelConfig} concat={false} />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </form>
  );
};

export default ItemFields;
