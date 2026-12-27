"use client";

import { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import FieldError from "../FieldError";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SettingsGroup, DependentBlock } from "../builder/SettingsBlocks";

const TYPE_OPTIONS = [
  { value: "input", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "select", label: "Dropdown" },
  { value: "radio", label: "Multiple choice" },
  { value: "checkbox", label: "Checkbox" },
];

function CheckField({ label, checked, onChange, disabled }) {
  return (
    <div className="flex h-10 items-center gap-2 rounded-lg border bg-background px-3">
      <Checkbox checked={Boolean(checked)} onCheckedChange={onChange} disabled={disabled} />
      <span className={`text-sm ${checked ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{label}</span>
    </div>
  );
}

const CustomNotesEditor = ({ value = [], onChange, disabled, errors, addButtonClassName = "", title = "Custom Fields", hideDescription = false, hideHeading = false }) => {
  const notes = Array.isArray(value) ? value : [];
  const [advancedOpen, setAdvancedOpen] = useState({});

  function setNote(idx, patch) {
    onChange?.(notes.map((n, i) => (i === idx ? { ...(n || {}), ...(patch || {}) } : n)));
  }

  function removeNote(idx) {
    onChange?.(notes.filter((_, i) => i !== idx));
  }

  function addNote() {
    onChange?.([
      ...(notes || []),
      {
        type: "input",
        label: "",
        required: false,
        helpText: "",
        placeholder: "",
        defaultValue: "",
        options: [{ label: "", value: "" }, { label: "", value: "" }],
      },
    ]);
  }

  function setOption(noteIdx, optIdx, patch) {
    const current = notes[noteIdx] || {};
    const options = Array.isArray(current.options) ? current.options : [];
    const nextOptions = options.map((o, i) => (i === optIdx ? { ...(o || {}), ...(patch || {}) } : o));
    setNote(noteIdx, { options: nextOptions });
  }

  function addOption(noteIdx) {
    const current = notes[noteIdx] || {};
    const options = Array.isArray(current.options) ? current.options : [];
    setNote(noteIdx, { options: [...options, { label: "", value: "" }] });
  }

  function removeOption(noteIdx, optIdx) {
    const current = notes[noteIdx] || {};
    const options = Array.isArray(current.options) ? current.options : [];
    const nextOptions = options.filter((_, i) => i !== optIdx);
    setNote(noteIdx, { options: nextOptions });
  }

  return (
    <SettingsGroup
      title={hideHeading ? null : title}
      description={hideHeading || hideDescription ? undefined : "Extra questions asked at checkout. Give it a label and pick an answer type."}
      aside={
        hideHeading ? null : (
          <span className="text-xs text-muted-foreground">
            {notes.length} {notes.length === 1 ? "field" : "fields"}
          </span>
        )
      }
    >
      <div className="space-y-3">
        {notes.length ? (
          <div className="space-y-2">
            {notes.map((note, idx) => {
              const n = note || {};
              const type = String(n.type || "input");
              const noteErrors = (errors && typeof errors === "object" ? errors[idx] : null) || {};
              const options = Array.isArray(n.options) ? n.options : [];
              const optionsErrors = Array.isArray(noteErrors.options) ? noteErrors.options : [];
              const showOptions = type === "select" || type === "radio";
              const showPlaceholder = type === "input" || type === "textarea";
              const showDefaultString = type === "input" || type === "textarea" || type === "select" || type === "radio";
              const showDefaultBoolean = type === "checkbox";

              const hasAdvancedValue = showPlaceholder
                ? Boolean(String(n.placeholder ?? "").trim()) || Boolean(String(n.defaultValue ?? "").trim())
                : showDefaultBoolean
                  ? Boolean(n.defaultValue)
                  : Boolean(String(n.defaultValue ?? "").trim());
              const advancedKey = String(n.id || idx);
              const isAdvancedOpen = advancedOpen[advancedKey] !== undefined ? advancedOpen[advancedKey] : hasAdvancedValue;

              return (
                <div key={n.id || idx} className="rounded-lg border bg-background p-3 transition hover:bg-muted/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid w-full grid-cols-1 gap-2 md:grid-cols-3">
                      <div className="space-y-1.5 md:col-span-2">
                        <Label>Field label <span className="text-destructive">*</span></Label>
                        <Input
                          value={String(n.label ?? "")}
                          onChange={(e) => setNote(idx, { label: e.target.value })}
                          placeholder="e.g. Zakat year"
                          disabled={disabled}
                        />
                        <FieldError message={noteErrors.label} />
                      </div>

                      <div className="space-y-1.5 md:col-span-1">
                        <Label>Answer type <span className="text-destructive">*</span></Label>
                        <AdminSelect
                          value={type}
                          onChange={(next) => setNote(idx, { type: next })}
                          options={TYPE_OPTIONS}
                          disabled={disabled}
                          className="w-full"
                        />
                        <FieldError message={noteErrors.type} />
                      </div>

                      <div className="space-y-1.5 md:col-span-2">
                        <Label>Helper text (optional)</Label>
                        <Input
                          value={String(n.helpText ?? "")}
                          onChange={(e) => setNote(idx, { helpText: e.target.value })}
                          placeholder="Shown under the field at checkout"
                          disabled={disabled}
                        />
                        <FieldError message={noteErrors.helpText} />
                      </div>

                      <div className="space-y-1.5 md:col-span-1">
                        <Label>Required</Label>
                        <CheckField
                          label="Donor must fill this in"
                          checked={Boolean(n.required)}
                          onChange={(checked) => setNote(idx, { required: checked })}
                          disabled={disabled}
                        />
                        <FieldError message={noteErrors.required} />
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeNote(idx)}
                      disabled={disabled}
                      aria-label="Remove custom field"
                    >
                      <Trash2 />
                    </Button>
                  </div>

                  {showOptions ? (
                    <DependentBlock className="mt-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-foreground">Choices</div>
                          <div className="mt-1 text-xs text-muted-foreground">Add at least two choices. Each choice value must be different.</div>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={() => addOption(idx)} disabled={disabled}>
                          Add choice
                        </Button>
                      </div>

                      <div className="mt-3 space-y-2">
                        {options.map((opt, optIdx) => {
                          const o = opt || {};
                          const oErr = (optionsErrors && typeof optionsErrors === "object" ? optionsErrors[optIdx] : null) || {};
                          return (
                            <div key={o.id || optIdx} className="grid grid-cols-1 gap-2 md:grid-cols-5">
                              <div className="space-y-1.5 md:col-span-2">
                                <Label>Label <span className="text-destructive">*</span></Label>
                                <Input
                                  value={String(o.label ?? "")}
                                  onChange={(e) => setOption(idx, optIdx, { label: e.target.value })}
                                  placeholder="e.g. Zakat"
                                  disabled={disabled}
                                />
                                <FieldError message={oErr.label} />
                              </div>

                              <div className="space-y-1.5 md:col-span-2">
                                <Label>Value <span className="text-destructive">*</span></Label>
                                <Input
                                  value={String(o.value ?? "")}
                                  onChange={(e) => setOption(idx, optIdx, { value: e.target.value })}
                                  placeholder="e.g. zakat"
                                  disabled={disabled}
                                />
                                <FieldError message={oErr.value} />
                              </div>

                              <div className="space-y-1.5 md:col-span-1">
                                <Label>Remove</Label>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  onClick={() => removeOption(idx, optIdx)}
                                  disabled={disabled}
                                  className="w-full"
                                >
                                  <Trash2 />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <FieldError message={noteErrors.optionsMessage} />
                    </DependentBlock>
                  ) : null}

                  <div className="mt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAdvancedOpen((prev) => ({ ...prev, [advancedKey]: !isAdvancedOpen }))}
                      className="gap-1.5 px-1 text-xs text-muted-foreground"
                    >
                      <ChevronDown className={`size-3.5 transition-transform ${isAdvancedOpen ? "rotate-180" : ""}`} />
                      Advanced options
                    </Button>

                    {isAdvancedOpen ? (
                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {showPlaceholder ? (
                          <div className="space-y-1.5 md:col-span-2">
                            <Label>Placeholder (optional)</Label>
                            <Input
                              value={String(n.placeholder ?? "")}
                              onChange={(e) => setNote(idx, { placeholder: e.target.value })}
                              placeholder="Grey example text inside the field"
                              disabled={disabled}
                            />
                            <FieldError message={noteErrors.placeholder} />
                          </div>
                        ) : null}

                        {showDefaultString ? (
                          <div className={`space-y-1.5 ${showPlaceholder ? "md:col-span-1" : "md:col-span-3"}`}>
                            <Label>Pre-filled answer (optional)</Label>
                            {type === "select" || type === "radio" ? (
                              <AdminSelect
                                value={String(n.defaultValue ?? "")}
                                onChange={(next) => setNote(idx, { defaultValue: next })}
                                options={[
                                  { value: "", label: "No default" },
                                  ...options
                                    .map((o) => {
                                      const value = String((o && o.value) || "").trim();
                                      if (!value) return null;
                                      return { value, label: String((o && o.label) || "").trim() || value };
                                    })
                                    .filter(Boolean),
                                ]}
                                disabled={disabled}
                                className="w-full"
                              />
                            ) : (
                              <Input
                                value={String(n.defaultValue ?? "")}
                                onChange={(e) => setNote(idx, { defaultValue: e.target.value })}
                                placeholder="Leave blank for none"
                                disabled={disabled}
                              />
                            )}
                            <FieldError message={noteErrors.defaultValue} />
                          </div>
                        ) : null}

                        {showDefaultBoolean ? (
                          <div className="space-y-1.5 md:col-span-3">
                            <Label>Pre-filled answer</Label>
                            <CheckField
                              label={Boolean(n.defaultValue) ? "Checked by default" : "Unchecked by default"}
                              checked={Boolean(n.defaultValue)}
                              onChange={(checked) => setNote(idx, { defaultValue: checked })}
                              disabled={disabled}
                            />
                            <FieldError message={noteErrors.defaultValue} />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
            No custom fields added.
          </div>
        )}

        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addNote}
            disabled={disabled}
            className={addButtonClassName}
          >
            Add field
          </Button>
        </div>
      </div>
    </SettingsGroup>
  );
}
export default CustomNotesEditor;
