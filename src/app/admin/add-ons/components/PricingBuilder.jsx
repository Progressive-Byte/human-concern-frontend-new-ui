import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function InputRow({ input, index, onChange, onRemove }) {
  return (
    <Card className="gap-0 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-semibold text-foreground">Input #{index + 1}</div>
        <Button type="button" variant="outline" size="sm" onClick={onRemove}>
          Remove
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Key</Label>
          <Input
            value={String(input?.key || "")}
            onChange={(e) => onChange({ ...input, key: e.target.value })}
            placeholder="e.g. persons"
          />
          <p className="text-xs text-muted-foreground">Must match: a-z, 0-9, underscore (starts with a letter).</p>
        </div>

        <div className="space-y-1.5">
          <Label>Label</Label>
          <Input
            value={String(input?.label || "")}
            onChange={(e) => onChange({ ...input, label: e.target.value })}
            placeholder="e.g. Number of persons"
          />
        </div>
      </div>
    </Card>
  );
}

const PricingBuilder = ({ mode, pricing, baseUnitAmount, onChangeMode, onChangePricing }) => {
  const m = String(mode || "fixed");
  const p = pricing || {};
  const inputs = Array.isArray(p.inputs) ? p.inputs : [];

  return (
    <Card className="gap-0 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm font-semibold text-foreground">Pricing</div>
          <div className="mt-1 text-xs text-muted-foreground">Use fixed price or a formula with inputs.</div>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant={m === "fixed" ? "default" : "outline"} onClick={() => onChangeMode?.("fixed")}>
            Fixed
          </Button>
          <Button type="button" variant={m === "formula" ? "default" : "outline"} onClick={() => onChangeMode?.("formula")}>
            Formula
          </Button>
        </div>
      </div>

      {m === "formula" ? (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Base Unit Amount</Label>
              <Input value={String(baseUnitAmount ?? "")} readOnly className="cursor-not-allowed bg-muted" />
              <p className="text-xs text-muted-foreground">Used as variable: baseUnitAmount</p>
            </div>

            <div className="space-y-1.5">
              <Label>Formula</Label>
              <Input
                value={String(p.formula || "")}
                onChange={(e) => onChangePricing?.({ ...p, formula: e.target.value })}
                placeholder="e.g. baseUnitAmount * persons"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-foreground">Inputs</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChangePricing?.({
                  ...p,
                  inputs: [...inputs, { key: "", label: "" }],
                })
              }
            >
              Add Input
            </Button>
          </div>

          <div className="space-y-3">
            {inputs.length === 0 ? <div className="text-xs text-muted-foreground">No inputs yet.</div> : null}
            {inputs.map((inp, idx) => (
              <InputRow
                key={`${idx}`}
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
        </div>
      ) : (
        <div className="mt-4 rounded-lg border bg-background px-4 py-3 text-xs text-muted-foreground">
          Fixed pricing uses the top-level Amount field.
        </div>
      )}
    </Card>
  );
}

export default PricingBuilder;
