import { useId } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FormulaCanvas from "./FormulaCanvas";
import { createBlock, createVariable, emptyPricing } from "./formulaBlocks";

function VariableRow({ input, index, onChange, onRemove }) {
  const idPrefix = useId();
  const keyId = `${idPrefix}-key`;
  const labelId = `${idPrefix}-label`;

  return (
    <div className="grid grid-cols-1 gap-3 border-t border-border px-3 py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_36px] sm:items-start">
      <div className="space-y-1.5">
        <Label htmlFor={keyId} className="text-xs">Variable name <span className="text-destructive">*</span></Label>
        <Input
          id={keyId}
          value={input.key}
          onChange={(e) => onChange({ ...input, key: e.target.value })}
          placeholder="e.g. persons"
          className="h-11 sm:h-9"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={labelId} className="text-xs">Shown to donor <span className="text-destructive">*</span></Label>
        <Input
          id={labelId}
          value={input.label}
          onChange={(e) => onChange({ ...input, label: e.target.value })}
          placeholder="e.g. Number of persons"
          className="h-11 sm:h-9"
        />
      </div>

      <div className="flex justify-end sm:pt-6">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove variable ${index + 1}`}
          className="size-11 text-muted-foreground hover:text-destructive sm:size-9"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

const PricingBuilder = ({ pricing, baseUnitAmount, onChangePricing }) => {
  const { inputs, blocks } = pricing;

  function addVariable() {
    onChangePricing({
      inputs: [...inputs, createVariable()],
      // Most formulas start with the amount.
      blocks: inputs.length === 0 && blocks.length === 0 ? [createBlock("base")] : blocks,
    });
  }

  function removeVariable(id) {
    const nextInputs = inputs.filter((input) => input.id !== id);
    onChangePricing(
      nextInputs.length
        ? { inputs: nextInputs, blocks: blocks.filter((block) => block.value !== id) }
        : emptyPricing()
    );
  }

  return (
    <div className="space-y-3 rounded-xl bg-muted/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-semibold text-foreground">
          Formula <span className="font-normal text-muted-foreground">(optional)</span>
        </div>
        <div className="flex items-center gap-2">
          {inputs.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10 sm:h-8"
              onClick={() => onChangePricing(emptyPricing())}
            >
              Use fixed amount
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5 sm:h-8" onClick={addVariable}>
            <Plus className="size-3.5" />
            Advanced variable
          </Button>
        </div>
      </div>

      {inputs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background px-3 py-4 text-center text-xs text-muted-foreground">
          Fixed amount is used. Add a variable to use a formula.
        </div>
      ) : (
        <>
          <FormulaCanvas
            blocks={blocks}
            inputs={inputs}
            baseUnitAmount={baseUnitAmount}
            onChangeBlocks={(nextBlocks) => onChangePricing({ inputs, blocks: nextBlocks })}
          />
          <p className="text-xs text-muted-foreground">× and ÷ are calculated before + and −. Use ( ) to change that.</p>

          <div className="overflow-hidden rounded-xl border border-border bg-background">
            {inputs.map((input, index) => (
              <VariableRow
                key={input.id}
                input={input}
                index={index}
                onChange={(next) =>
                  onChangePricing({ inputs: inputs.map((item) => (item.id === next.id ? next : item)), blocks })
                }
                onRemove={() => removeVariable(input.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default PricingBuilder;
