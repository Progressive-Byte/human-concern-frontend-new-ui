"use client";

import { useEffect, useState } from "react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { getAdminForms } from "@/services/admin";

/** Picks the form that receives every donation from the public Zakat calculator. */
const ZakatFormField = ({ value, disabled, onChange }) => {
  const [forms, setForms] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    getAdminForms({ status: "published", formKind: "complex", options: true })
      .then((res) => alive && setForms(res?.data?.items || []))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const options = [
    { value: "", label: "No form (show all Zakat campaigns)" },
    ...(forms || []).map((form) => ({ value: form.id, label: form.name })),
  ];
  // Keep the saved form visible when it was moved to draft or archived.
  const isMissing = Boolean(value) && !options.some((option) => option.value === value);
  if (isMissing) options.push({ value, label: forms ? "Chosen form (not published)" : "Chosen form" });

  let help = "Donors see one Donate button. It opens this form with their Zakat amount.";
  if (failed) help = "Could not load the forms. Refresh the page and try again.";
  else if (isMissing && forms) help = "This form is not published, so donors see all Zakat campaigns for now.";

  return (
    <Field>
      <FieldLabel htmlFor="zakat-form">Zakat calculator form</FieldLabel>
      <AdminSelect
        id="zakat-form"
        value={value}
        options={options}
        disabled={disabled || !forms}
        className="w-full"
        onChange={onChange}
      />
      <FieldDescription>{help}</FieldDescription>
      <FieldDescription>
        The form must be a published complex form. It must accept USD and have a Zakat eligible cause. To hide it from
        public lists, turn off Listed in the form.
      </FieldDescription>
    </Field>
  );
};

export default ZakatFormField;
