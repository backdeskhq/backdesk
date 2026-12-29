import React from "react";
import { useNavigate } from "react-router";
import _ from "lodash";
import { Loader2 } from "lucide-react";
import { Button, Checkbox, toast } from "@/ui";

import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import FieldEditor from "../forms/FieldEditor";
import { Modal, ModalError, Spacer } from "./Modal";
import { t } from "@/i18n";

const getFields = (modelKeys, onlyRequired) =>
  (onlyRequired ? modelKeys.filter((key) => key.required === true) : modelKeys).map((field) => field.path);

// Creation of an item of a model; redirects to the new item once saved
const NewItemModal = ({ model, closeFn }) => {
  const navigate = useNavigate();
  const bodyRef = React.useRef(null);
  const dbRefAttribute = modelsUtils.getDbNativeId();
  const modelConfig = cacheHelper.getModelConfig(model);
  // The id is set by the database, and only the fields at the "write" level are written from the panel
  const modelKeys = cacheHelper
    .getModelKeys(model)
    .filter((field) => field.path !== dbRefAttribute && modelsUtils.isWritableField(model, field.path));
  const requiredFields = getFields(modelKeys, true);
  const hasRequired = requiredFields.length > 0;

  // Default values of the fields
  const [data, setData] = React.useState(() => {
    const initialData = {};
    modelKeys.forEach((field) => {
      if (field && typeof field.default !== "undefined") {
        _.set(initialData, field.path, field.default);
      }
    });
    return initialData;
  });
  const [onlyRequired, setOnlyRequired] = React.useState(hasRequired);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const fields = getFields(modelKeys, onlyRequired);
  const canSubmit = requiredFields.every((field) => _.get(data, field));

  const submit = (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    // References are sent as their id
    const params = {};
    Object.keys(data).forEach((field) => {
      if (typeof data[field] !== "undefined") {
        params[field] = data[field] && data[field].type === "ref" ? data[field].id : data[field];
      }
    });

    modelsUtils
      .saveModelEntry(model, params)
      .then(({ data: created }) => {
        toast.success(t("The {name} has been created", { name: modelsUtils.getName(model) }));
        navigate(modelsUtils.getModelItemPath(model, created.id));
      })
      .catch((e) => {
        setSaving(false);
        setError(utils.getErrorMessage(e));
        if (bodyRef.current) {
          bodyRef.current.scrollIntoView({ block: "start" });
        }
      });
  };

  return (
    <Modal
      size="lg"
      title={t("New {name}", { name: modelsUtils.getName(model) })}
      onClose={closeFn}
      onSubmit={submit}
      footer={
        <>
          {hasRequired && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary">
              <Checkbox checked={onlyRequired} onCheckedChange={(checked) => setOnlyRequired(!!checked)} />
              {t("Only show the required fields")}
            </label>
          )}
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          <Button type="submit" variant="primary" disabled={saving || !canSubmit}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("Create")}
          </Button>
        </>
      }
    >
      <div ref={bodyRef} />
      <ModalError>{error}</ModalError>
      <dl className="m-0 pb-2">
        {fields.map((attr) => (
          <div
            key={attr}
            className="grid grid-cols-[180px_minmax(0,1fr)] items-start gap-4 border-0 border-b border-solid border-fill py-2.5 last:border-b-0 max-sm:grid-cols-1 max-sm:gap-1"
          >
            <dt className="pt-1.5 text-sm text-muted">
              {modelsUtils.getFieldLabel(model, attr)}
              {requiredFields.includes(attr) && <span className="text-danger-text"> *</span>}
            </dt>
            <dd className="m-0 min-w-0">
              <FieldEditor
                data={data}
                attr={attr}
                modelConfig={modelConfig}
                handleChange={(field, value) => setData((prev) => ({ ...prev, [field]: value }))}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
};

export default NewItemModal;
