"use client";

import { Trash2 } from "lucide-react";
import FieldError from "../FieldError";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const SuggestedAmountsEditor = ({ currencyLabel = "", value = [], onChange, disabled, errors }) => {
  const items = Array.isArray(value) ? value : [];

  function setItem(idx, patch) {
    onChange?.(
      items.map((it, i) => (i === idx ? { ...(it || {}), ...(patch || {}) } : it))
    );
  }

  function setDefault(idx) {
    onChange?.(items.map((it, i) => ({ ...(it || {}), isDefault: i === idx })));
  }

  function addRow() {
    onChange?.([...(items || []), { value: "", description: "" }]);
  }

  function removeRow(idx) {
    const next = items.filter((_, i) => i !== idx);
    if (next.length && !next.some((x) => Boolean(x?.isDefault))) {
      next[0] = { ...(next[0] || {}), isDefault: true };
    }
    onChange?.(next);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Suggested Amounts</CardTitle>
        <CardDescription>Preset donation amounts shown to donors</CardDescription>
      </CardHeader>

      <CardContent>
      <div className="space-y-2">
        {items.length ? (
          <>
            <div className="hidden gap-2 px-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:grid sm:grid-cols-[120px_minmax(0,1fr)_110px_36px]">
              <span>Amount{currencyLabel ? ` (${currencyLabel})` : ""}</span>
              <span>Description</span>
              <span>Default</span>
              <span />
            </div>

            {items.map((it, idx) => {
              const row = it || {};
              const rowErrors = (errors && typeof errors === "object" ? errors[idx] : null) || {};
              return (
                <div
                  key={row.id || idx}
                  className="flex items-start gap-2 rounded-xl border bg-background p-2.5 transition hover:bg-muted/50"
                >
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[120px_minmax(0,1fr)_110px]">
                    <div>
                      <Input
                        value={String(row.value ?? "")}
                        onChange={(e) => setItem(idx, { value: e.target.value })}
                        inputMode="decimal"
                        placeholder={currencyLabel ? `Amount (${currencyLabel})` : "Amount"}
                        aria-label={`Amount ${idx + 1}`}
                        disabled={disabled}
                        className="h-9"
                      />
                      <FieldError message={rowErrors.value} />
                    </div>

                    <div>
                      <Input
                        value={String(row.description ?? "")}
                        onChange={(e) => setItem(idx, { description: e.target.value })}
                        maxLength={120}
                        placeholder="Description (optional)"
                        aria-label={`Description ${idx + 1}`}
                        disabled={disabled}
                        className="h-9"
                      />
                      <FieldError message={rowErrors.description} />
                    </div>

                    <RadioGroup
                      value={row.isDefault ? "default" : ""}
                      onValueChange={() => setDefault(idx)}
                      disabled={disabled}
                      className="flex h-9 items-center gap-2 rounded-lg border bg-background px-2.5"
                    >
                      <RadioGroupItem value="default" id={`suggested-default-${idx}`} disabled={disabled} />
                      <Label
                        htmlFor={`suggested-default-${idx}`}
                        className={row.isDefault ? "font-semibold" : "text-muted-foreground"}
                      >
                        Default
                      </Label>
                    </RadioGroup>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeRow(idx)}
                    disabled={disabled}
                    aria-label="Remove suggested amount"
                    className="size-11 shrink-0 lg:size-8"
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </>
        ) : (
          <div className="rounded-xl border bg-background p-3 text-sm text-muted-foreground">
            No suggested amounts added.
          </div>
        )}

        <div>
          <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={disabled} className="min-h-11 sm:min-h-9">
            Add Amount
          </Button>
        </div>
      </div>
      </CardContent>
    </Card>
  );
}

export default SuggestedAmountsEditor;
