"use client";

import { useId } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SettingsGroup } from "../../components/builder/SettingsBlocks";

const MAX_PRESETS = 12;

/*
  Amounts are typed by hand, so anything that is not a number is dropped as it is typed. One decimal
  point with at most two places is kept, because the value is money. This also covers a pasted value.
*/
function toAmountInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");

  if (dot === -1) return cleaned;

  const whole = cleaned.slice(0, dot) || "0";
  const decimals = cleaned
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, 2);

  return `${whole}.${decimals}`;
}

/*
  One list of amount rows, used for both the one-time amounts and the monthly ones.

  `collapsed` hides the rows and the Add button, so a section that is switched off can still show its
  title and its switch. `toggle` is a slot for that switch, sitting on the right of the title.
*/
const PresetListEditor = ({
  title,
  hint,
  amountPlaceholder = "Amount",
  currencyLabel = "",
  presets = [],
  defaultAmount = "",
  onChange,
  onDefaultChange,
  onDirty,
  disabled = false,
  toggle = null,
  collapsed = false,
}) => {
  const idBase = useId();
  const rows = Array.isArray(presets) ? presets : [];

  function updateRow(index, patch) {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    const oldAmount = String(rows[index]?.amount ?? "");
    const nextAmount = String(next[index]?.amount ?? "");

    /* The default follows its own row when that row's amount is edited. */
    if (String(defaultAmount) === oldAmount && nextAmount !== oldAmount) {
      onDefaultChange?.(nextAmount);
    } else if (!String(defaultAmount).trim() && Number(nextAmount) > 0) {
      /* A brand-new list takes the first amount typed as its default. */
      onDefaultChange?.(nextAmount);
    }

    onChange(next);
    onDirty?.();
  }

  function addRow() {
    if (rows.length >= MAX_PRESETS) return;
    onChange([...rows, { amount: "", description: "" }]);
    onDirty?.();
  }

  function removeRow(index) {
    const removed = rows[index];
    const next = rows.filter((_, i) => i !== index);

    /* Removing the default row moves the choice to the new first row. */
    if (String(defaultAmount) === String(removed?.amount ?? "")) {
      onDefaultChange?.(next[0]?.amount ?? "");
    }

    onChange(next);
    onDirty?.();
  }

  return (
    <SettingsGroup
      title={title}
      description={hint}
      aside={
        <div className="flex flex-wrap items-center justify-end gap-3">
          {collapsed ? null : (
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{rows.length}</span> of {MAX_PRESETS}
            </span>
          )}
          {toggle}
        </div>
      }
    >
      <div className="space-y-2" hidden={collapsed}>
        {rows.length ? (
          <>
            <div className="hidden gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[140px_minmax(0,1fr)_100px_36px]">
              <span>Amount{currencyLabel ? ` (${currencyLabel})` : ""}</span>
              <span>Description</span>
              <span>Default</span>
              <span />
            </div>

            {rows.map((row, index) => {
              const isDefault =
                Number(row?.amount) > 0 && String(defaultAmount) === String(row?.amount);
              const canDefault = Number(row?.amount) > 0;
              const radioId = `${idBase}-default-${index}`;

              return (
                <div
                  key={index}
                  className="flex items-start gap-2 rounded-lg border bg-background p-2 transition hover:bg-muted/40"
                >
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[140px_minmax(0,1fr)_100px]">
                    <div>
                      <Input
                        value={row?.amount ?? ""}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${amountPlaceholder} ${index + 1}`}
                        disabled={disabled}
                        onChange={(e) => updateRow(index, { amount: toAmountInput(e.target.value) })}
                        placeholder={amountPlaceholder}
                        className="h-9"
                      />
                    </div>

                    <div>
                      <Input
                        value={row?.description ?? ""}
                        maxLength={300}
                        aria-label={`Description ${index + 1}`}
                        disabled={disabled}
                        onChange={(e) => updateRow(index, { description: e.target.value })}
                        placeholder="What it provides (optional)"
                        className="h-9"
                      />
                    </div>

                    <RadioGroup
                      value={isDefault ? "default" : ""}
                      onValueChange={() => {
                        onDefaultChange?.(row?.amount ?? "");
                        onDirty?.();
                      }}
                      disabled={disabled || !canDefault}
                      className="flex h-9 items-center gap-2 rounded-lg border bg-background px-2"
                    >
                      <RadioGroupItem value="default" id={radioId} disabled={disabled || !canDefault} />
                      <Label
                        htmlFor={radioId}
                        className={isDefault ? "font-semibold" : "text-muted-foreground"}
                      >
                        Default
                      </Label>
                    </RadioGroup>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeRow(index)}
                    disabled={disabled}
                    aria-label="Remove amount"
                    className="size-11 shrink-0 lg:size-8"
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRow}
                disabled={disabled || rows.length >= MAX_PRESETS}
                className="min-h-11 sm:min-h-9"
              >
                Add amount
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed bg-muted/30 px-3 py-2.5">
            <span className="text-sm text-muted-foreground">No amounts added yet.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addRow}
              disabled={disabled}
              className="min-h-11 sm:min-h-9"
            >
              Add amount
            </Button>
          </div>
        )}
      </div>
    </SettingsGroup>
  );
};

export default PresetListEditor;
