import React from "react";
import { Button, Input, Select } from "@/ui";

import DateTimeInput from "../forms/DateTimeInput";
import { FormRow, Modal, Spacer } from "./Modal";
import { t } from "@/i18n";

// Form asked by an action of the host application before running it
// data: { title, submitLabel, fields: [{ name, label, type: "text" | "number" | "date" | "select", required,
// defaultValue, placeholder, isFloat, options }] }; requestFn(values) runs the action and closes the modal
const NeedFieldsModal = ({ data, requestFn, closeFn }) => {
  const fields = (data && data.fields) || [];
  const [values, setValues] = React.useState(() =>
    fields.reduce(
      (acc, field) => ({ ...acc, [field.name]: field.defaultValue !== undefined ? field.defaultValue : "" }),
      {}
    )
  );
  const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const submit = (event) => {
    event.preventDefault();
    requestFn(values);
  };

  const control = (field) => {
    const id = `need-field-${field.name}`;
    if (field.type === "date") {
      return (
        <DateTimeInput
          id={id}
          value={values[field.name] || null}
          required={field.required}
          onChange={(date) => set(field.name, date)}
        />
      );
    } else if (field.type === "number") {
      return (
        <Input
          id={id}
          type="number"
          step={field.isFloat ? "0.01" : "1"}
          value={values[field.name] ?? ""}
          required={field.required}
          placeholder={field.placeholder}
          onChange={(e) => set(field.name, e.target.value)}
        />
      );
    } else if (field.type === "select") {
      const options = field.options || [];
      return (
        <Select
          inputId={id}
          options={options}
          value={options.find((option) => option.value === values[field.name]) || null}
          onChange={(option) => set(field.name, option.value)}
          placeholder={field.placeholder || t("Select…")}
        />
      );
    }
    return (
      <Input
        id={id}
        value={values[field.name] ?? ""}
        required={field.required}
        placeholder={field.placeholder}
        onChange={(e) => set(field.name, e.target.value)}
      />
    );
  };

  return (
    <Modal
      title={(data && data.title) || t("Required fields to continue")}
      onClose={closeFn}
      onSubmit={submit}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          <Button type="submit" variant="primary">
            {(data && data.submitLabel) || t("Submit")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 pb-2">
        {fields.map((field) => (
          <FormRow
            key={field.name}
            label={`${field.label || field.name}${field.required ? " *" : ""}`}
            htmlFor={`need-field-${field.name}`}
          >
            {control(field)}
          </FormRow>
        ))}
      </div>
    </Modal>
  );
};

export default NeedFieldsModal;
