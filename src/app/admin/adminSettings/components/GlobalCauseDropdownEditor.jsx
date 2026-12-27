"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const GLOBAL_CAUSE_DROPDOWN_KEY = "global_cause_dropdown";

function buildEmptyField() {
  return {
    key: GLOBAL_CAUSE_DROPDOWN_KEY,
    type: "select",
    label: "",
    required: false,
    helpText: "",
    options: [
      { label: "", value: "" },
      { label: "", value: "" },
    ],
  };
}

export default function GlobalCauseDropdownEditor({
  value = null,
  onChange,
  disabled = false,
  errors = {},
}) {
  const field = value && typeof value === "object" ? value : null;
  const options = Array.isArray(field?.options) ? field.options : [];

  function replaceField(next) {
    onChange?.(next);
  }

  function patchField(patch) {
    if (!field) return;
    replaceField({ ...field, ...patch });
  }

  function setOption(index, patch) {
    patchField({
      options: options.map((option, i) => (i === index ? { ...option, ...patch } : option)),
    });
  }

  function addOption() {
    patchField({ options: [...options, { label: "", value: "" }] });
  }

  function removeOption(index) {
    patchField({ options: options.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Checkbox
          id="global-cause-dropdown-enabled"
          checked={Boolean(field)}
          disabled={disabled}
          onCheckedChange={(checked) => replaceField(checked ? buildEmptyField() : null)}
        />
        <Label htmlFor="global-cause-dropdown-enabled">
          Show this dropdown on every complex donation form
        </Label>
      </div>

      {field ? (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field data-invalid={Boolean(errors.causeQuestion)}>
              <FieldLabel htmlFor="global-cause-question">Question *</FieldLabel>
              <Input
                id="global-cause-question"
                value={String(field.label || "")}
                onChange={(e) => patchField({ label: e.target.value })}
                placeholder="e.g. How did you hear about us?"
                disabled={disabled}
                aria-invalid={Boolean(errors.causeQuestion)}
              />
              <FieldError>{errors.causeQuestion}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="global-cause-help">Helper text (optional)</FieldLabel>
              <Input
                id="global-cause-help"
                value={String(field.helpText || "")}
                onChange={(e) => patchField({ helpText: e.target.value })}
                placeholder="Shown under the dropdown"
                disabled={disabled}
              />
            </Field>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="global-cause-required"
              checked={field.required === true}
              disabled={disabled}
              onCheckedChange={(checked) => patchField({ required: Boolean(checked) })}
            />
            <Label htmlFor="global-cause-required">Donor must choose an option</Label>
          </div>

          <div className="rounded-lg bg-muted/50 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-foreground">Dropdown options</div>
                <div className="mt-1 text-xs text-muted-foreground">Add at least two options.</div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addOption} disabled={disabled}>
                Add option
              </Button>
            </div>

            <div className="mt-3 space-y-2">
              {options.map((option, index) => (
                <div key={option.id || index} className="grid grid-cols-1 gap-2 md:grid-cols-5">
                  <div className="md:col-span-2">
                    <Field data-invalid={Boolean(errors.causeOptions)}>
                      <FieldLabel htmlFor={`global-cause-option-label-${index}`}>Label *</FieldLabel>
                      <Input
                        id={`global-cause-option-label-${index}`}
                        value={String(option.label || "")}
                        onChange={(e) => setOption(index, { label: e.target.value })}
                        placeholder="e.g. Social media"
                        disabled={disabled}
                        aria-invalid={Boolean(errors.causeOptions)}
                      />
                    </Field>
                  </div>

                  <div className="md:col-span-2">
                    <Field data-invalid={Boolean(errors.causeOptions)}>
                      <FieldLabel htmlFor={`global-cause-option-value-${index}`}>Value *</FieldLabel>
                      <Input
                        id={`global-cause-option-value-${index}`}
                        value={String(option.value || "")}
                        onChange={(e) => setOption(index, { value: e.target.value })}
                        placeholder="e.g. social"
                        disabled={disabled}
                        aria-invalid={Boolean(errors.causeOptions)}
                      />
                    </Field>
                  </div>

                  <div className="flex items-end md:col-span-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeOption(index)}
                      disabled={disabled || options.length <= 2}
                      aria-label="Remove option"
                      title={options.length <= 2 ? "At least two options are required" : "Remove option"}
                      className="w-full md:w-9"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <FieldError>{errors.causeOptions}</FieldError>
          </div>
        </div>
      ) : null}
    </div>
  );
}
