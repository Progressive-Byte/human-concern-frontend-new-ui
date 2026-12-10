"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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
  presets = [],
  defaultAmount = "",
  onChange,
  onDefaultChange,
  onDirty,
  disabled = false,
  toggle = null,
  collapsed = false,
}) => {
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
    if (rows.length <= 1) return;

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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold leading-tight text-foreground">{title}</h2>
          {hint ? <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          {collapsed ? null : (
            <div className="text-[13px] text-muted-foreground">
              <span className="font-semibold text-foreground">{rows.length}</span> of {MAX_PRESETS}
            </div>
          )}
          {toggle}
        </div>
      </div>

      <div className="mt-4 space-y-3" hidden={collapsed}>
        {rows.map((row, index) => {
          const isDefault =
            Number(row?.amount) > 0 && String(defaultAmount) === String(row?.amount);

          return (
            <div
              key={index}
              className="flex flex-col gap-3 rounded-xl border bg-muted/40 p-3 sm:flex-row sm:items-center"
            >
              <div className="flex w-full items-center gap-1 rounded-lg border bg-background px-3 sm:w-[170px]">
                <span aria-hidden="true" className="text-[13px] font-semibold text-muted-foreground">
                  $
                </span>
                <Input
                  value={row?.amount ?? ""}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={amountPlaceholder}
                  disabled={disabled}
                  onChange={(e) => updateRow(index, { amount: toAmountInput(e.target.value) })}
                  placeholder={amountPlaceholder}
                  className="border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                />
              </div>

              <div className="flex-1">
                <Input
                  value={row?.description ?? ""}
                  maxLength={300}
                  disabled={disabled}
                  onChange={(e) => updateRow(index, { description: e.target.value })}
                  placeholder="What it provides (optional)"
                />
              </div>

              <Button
                type="button"
                variant={isDefault ? "default" : "outline"}
                onClick={() => {
                  onDefaultChange?.(row?.amount ?? "");
                  onDirty?.();
                }}
                disabled={disabled || !(Number(row?.amount) > 0)}
              >
                {isDefault ? "Default" : "Set default"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => removeRow(index)}
                disabled={disabled || rows.length <= 1}
              >
                Remove
              </Button>
            </div>
          );
        })}
      </div>

      <div className="mt-4" hidden={collapsed}>
        <Button
          type="button"
          variant="outline"
          onClick={addRow}
          disabled={disabled || rows.length >= MAX_PRESETS}
        >
          Add amount
        </Button>
      </div>
    </Card>
  );
}

export default PresetListEditor;
