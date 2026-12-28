import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function InputRow({ input, index, onChange, onRemove }) {
  const idPrefix = useId();
  const keyId = `${idPrefix}-key`;
  const labelId = `${idPrefix}-label`;

  return (
    <div className="rounded-lg bg-background p-3">
      <div className="mb-2 flex items-center justify-between gap-2 sm:hidden">
        <span className="text-xs font-medium text-muted-foreground">Input {index + 1}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove input ${index + 1}`}
          className="size-8 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor={keyId} className="text-xs">Key <span className="text-destructive">*</span></Label>
          <Input
            id={keyId}
            value={String(input?.key || "")}
            onChange={(e) => onChange({ ...input, key: e.target.value })}
            placeholder="e.g. persons"
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={labelId} className="text-xs">Label <span className="text-destructive">*</span></Label>
          <Input
            id={labelId}
            value={String(input?.label || "")}
            onChange={(e) => onChange({ ...input, label: e.target.value })}
            placeholder="e.g. Number of persons"
            className="h-9"
          />
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove input ${index + 1}`}
          className="hidden size-9 text-muted-foreground hover:text-destructive sm:inline-flex"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Key uses lowercase letters, numbers, and underscores, and must start with a letter.
      </p>
    </div>
  );
}

const PricingBuilder = ({ mode, pricing, baseUnitAmount, onChangeMode, onChangePricing }) => {
  const baseId = useId();
  const baseAmountId = `${baseId}-base`;
  const formulaId = `${baseId}-formula`;
  const m = String(mode || "fixed");
  const p = pricing || {};
  const inputs = Array.isArray(p.inputs) ? p.inputs : [];

  return (
    <div className="space-y-4 rounded-xl bg-muted/30 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-foreground">Pricing</div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Use a fixed amount or calculate it from inputs.
          </p>
        </div>

        <div className="inline-flex w-fit rounded-lg bg-background p-1" role="group" aria-label="Pricing type">
          <Button
            type="button"
            size="sm"
            variant={m === "fixed" ? "default" : "ghost"}
            aria-pressed={m === "fixed"}
            className="h-7 px-3 text-xs"
            onClick={() => onChangeMode?.("fixed")}
          >
            Fixed
          </Button>
          <Button
            type="button"
            size="sm"
            variant={m === "formula" ? "default" : "ghost"}
            aria-pressed={m === "formula"}
            className="h-7 px-3 text-xs"
            onClick={() => onChangeMode?.("formula")}
          >
            Formula
          </Button>
        </div>
      </div>

      {m === "formula" ? (
        <div className="space-y-4 border-t border-border/60 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={baseAmountId} className="text-xs">Base unit amount</Label>
              <Input
                id={baseAmountId}
                value={String(baseUnitAmount ?? "")}
                readOnly
                className="h-9 cursor-not-allowed bg-muted"
              />
              <p className="text-xs text-muted-foreground">Variable: baseUnitAmount</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={formulaId} className="text-xs">Formula <span className="text-destructive">*</span></Label>
              <Input
                id={formulaId}
                value={String(p.formula || "")}
                onChange={(e) => onChangePricing?.({ ...p, formula: e.target.value })}
                placeholder="e.g. baseUnitAmount * persons"
                className="h-9 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-foreground">
              Inputs{inputs.length ? ` (${inputs.length})` : ""}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              onClick={() =>
                onChangePricing?.({
                  ...p,
                  inputs: [...inputs, { key: "", label: "" }],
                })
              }
            >
              <Plus className="size-3.5" />
              Add input
            </Button>
          </div>

          {inputs.length === 0 ? (
            <div className="rounded-lg bg-background px-3 py-4 text-center text-xs text-muted-foreground">
              No inputs yet. Add an input to use it in the formula.
            </div>
          ) : (
            <div className="space-y-2">
              {inputs.map((inp, idx) => (
                <InputRow
                  key={idx}
                  input={inp}
                  index={idx}
                  onChange={(next) => {
                    const copy = [...inputs];
                    copy[idx] = next;
                    onChangePricing?.({ ...p, inputs: copy });
                  }}
                  onRemove={() => {
                    const copy = inputs.filter((_, i) => i !== idx);
                    onChangePricing?.({ ...p, inputs: copy });
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="border-t border-border/60 pt-3 text-xs text-muted-foreground">
          Fixed pricing uses the Amount field above.
        </p>
      )}
    </div>
  );
};

export default PricingBuilder;
