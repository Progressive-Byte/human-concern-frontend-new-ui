import { Fragment, useId, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const OPERATORS = [
  { value: "+", label: "+" },
  { value: "-", label: "−" },
  { value: "*", label: "×" },
  { value: "/", label: "÷" },
];

function chainTokens(inputs) {
  return [
    { key: "baseUnitAmount", label: "Base amount", missing: false },
    ...inputs.map((inp, index) => {
      const key = String(inp?.key || "").trim();
      const label = String(inp?.label || "").trim();
      return {
        key: key || `variable_${index + 1}`,
        label: label || key || `Variable ${index + 1}`,
        missing: !key,
      };
    }),
  ];
}

function parseChainOperators(formula, tokens) {
  const keys = tokens.map((token) => token.key);
  if (keys.length < 2) return [];
  const matches = String(formula || "").match(/[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|[()+\-*/]/g) || [];
  if (matches.length !== keys.length * 2 - 1) return null;

  const operators = [];
  for (let index = 0; index < matches.length; index += 1) {
    if (index % 2 === 0) {
      if (matches[index] !== keys[index / 2]) return null;
    } else {
      if (!["+", "-", "*", "/"].includes(matches[index])) return null;
      operators.push(matches[index]);
    }
  }
  return operators;
}

function buildChainFormula(tokens, operators) {
  return tokens
    .map((token, index) => (index === 0 ? token.key : `${operators[index - 1] || "*"} ${token.key}`))
    .join(" ");
}

function alignOperators(operators, tokenCount) {
  const needed = Math.max(0, tokenCount - 1);
  const next = Array.isArray(operators) ? operators.slice(0, needed) : [];
  while (next.length < needed) next.push("*");
  return next;
}

function InputRow({ input, index, onChange, onRemove }) {
  const idPrefix = useId();
  const keyId = `${idPrefix}-key`;
  const labelId = `${idPrefix}-label`;

  return (
    <div className="rounded-lg bg-background p-3">
      <div className="mb-2 flex items-center justify-between gap-2 sm:hidden">
        <span className="text-xs font-medium text-muted-foreground">Variable {index + 1}</span>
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor={keyId} className="text-xs">Variable name <span className="text-destructive">*</span></Label>
          <Input
            id={keyId}
            value={String(input?.key || "")}
            onChange={(e) => onChange({ ...input, key: e.target.value })}
            placeholder="e.g. persons"
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={labelId} className="text-xs">Shown to donor <span className="text-destructive">*</span></Label>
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
          aria-label={`Remove variable ${index + 1}`}
          className="hidden size-9 text-muted-foreground hover:text-destructive sm:inline-flex"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Variable name uses lowercase letters, numbers, and underscores, and must start with a letter.
      </p>
    </div>
  );
}

const PricingBuilder = ({ mode, pricing, baseUnitAmount, onChangeMode, onChangePricing }) => {
  const m = String(mode || "fixed");
  const p = pricing || {};
  const inputs = Array.isArray(p.inputs) ? p.inputs : [];
  const tokens = chainTokens(inputs);
  const [operatorsDraft, setOperatorsDraft] = useState(null);
  const parsedOperators = parseChainOperators(p.formula, tokens);
  const fallbackOperators = tokens.slice(1).map(() => "*");
  const draftOperators =
    Array.isArray(operatorsDraft) && operatorsDraft.length === fallbackOperators.length
      ? operatorsDraft
      : fallbackOperators;
  const operators = parsedOperators ?? draftOperators;

  return (
    <div className="space-y-4 rounded-xl bg-muted/30 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-foreground">Pricing</div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Use a fixed amount or calculate it from variables.
          </p>
        </div>

        <div className="inline-flex w-fit rounded-lg bg-background p-1" role="group" aria-label="Pricing type">
          <Button
            type="button"
            size="sm"
            variant={m === "fixed" ? "default" : "ghost"}
            aria-pressed={m === "fixed"}
            className="h-10 px-3 text-xs sm:h-8"
            onClick={() => onChangeMode?.("fixed")}
          >
            Fixed
          </Button>
          <Button
            type="button"
            size="sm"
            variant={m === "formula" ? "default" : "ghost"}
            aria-pressed={m === "formula"}
            className="h-10 px-3 text-xs sm:h-8"
            onClick={() => onChangeMode?.("formula")}
          >
            Formula
          </Button>
        </div>
      </div>

      {m === "formula" ? (
        <div className="space-y-4 border-t border-border/60 pt-4">
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-background px-3 py-2 text-xs text-muted-foreground">
            <span>Base amount for formula</span>
            <span className="inline-flex h-7 items-center rounded-md border border-border bg-muted/50 px-2 font-mono text-[11px] text-foreground">
              baseUnitAmount = {String(baseUnitAmount ?? "").trim() || "0"}
            </span>
            <span>Uses the Amount above.</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-foreground">
              Variables{inputs.length ? ` (${inputs.length})` : ""}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 gap-1.5 sm:h-8"
              onClick={() => {
                const nextInputs = [...inputs, { key: "", label: "" }];
                const nextTokens = chainTokens(nextInputs);
                const nextOperators = alignOperators(operators, nextTokens.length);
                setOperatorsDraft(nextOperators);
                onChangePricing?.({
                  ...p,
                  inputs: nextInputs,
                });
              }}
            >
              <Plus className="size-3.5" />
              Add variable
            </Button>
          </div>

          {inputs.length === 0 ? (
            <div className="rounded-lg bg-background px-3 py-4 text-center text-xs text-muted-foreground">
              No variables yet. Add a variable to build the formula.
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {inputs.map((inp, idx) => (
                  <InputRow
                    key={idx}
                    input={inp}
                    index={idx}
                    onChange={(next) => {
                      const copy = [...inputs];
                      copy[idx] = next;
                      const nextTokens = chainTokens(copy);
                      const nextOperators = alignOperators(operators, nextTokens.length);
                      setOperatorsDraft(nextOperators);
                      onChangePricing?.({
                        ...p,
                        inputs: copy,
                        formula: buildChainFormula(nextTokens, nextOperators),
                      });
                    }}
                    onRemove={() => {
                      const copy = inputs.filter((_, i) => i !== idx);
                      const nextTokens = chainTokens(copy);
                      const nextOperators = alignOperators(
                        operators.filter((_, i) => i !== idx),
                        nextTokens.length,
                      );
                      setOperatorsDraft(nextOperators);
                      onChangePricing?.({
                        ...p,
                        inputs: copy,
                        formula: copy.length ? buildChainFormula(nextTokens, nextOperators) : "",
                      });
                    }}
                  />
                ))}
              </div>

              <div className="space-y-2 rounded-lg bg-background p-3">
                <div className="text-xs font-medium text-muted-foreground">Formula builder</div>
                <div className="flex flex-wrap items-center gap-2">
                  {tokens.map((token, index) => (
                    <Fragment key={`${token.key}-${index}`}>
                      {index > 0 ? (
                        <select
                          aria-label={`Operator between ${tokens[index - 1].label} and ${token.label}`}
                          value={operators[index - 1] || "*"}
                          disabled={tokens[index - 1].missing || token.missing}
                          onChange={(e) => {
                            const nextOperators = [...operators];
                            nextOperators[index - 1] = e.target.value;
                            setOperatorsDraft(nextOperators);
                            onChangePricing?.({
                              ...p,
                              formula: buildChainFormula(tokens, nextOperators),
                            });
                          }}
                          className="h-11 cursor-pointer rounded-md border border-input bg-background px-2 text-sm font-mono disabled:cursor-not-allowed disabled:opacity-50 sm:h-8"
                        >
                          {OPERATORS.map((operator) => (
                            <option key={operator.value} value={operator.value}>
                              {operator.label}
                            </option>
                          ))}
                        </select>
                      ) : null}
                      <span
                        className={`inline-flex h-11 items-center gap-1 rounded-md border px-2 text-xs font-medium sm:h-8 ${
                          token.missing
                            ? "border-destructive/40 bg-destructive/5 text-destructive"
                            : "border-border bg-muted/50 text-foreground"
                        }`}
                      >
                        <span className="max-w-[150px] truncate">{token.label}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{token.key}</span>
                      </span>
                    </Fragment>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Pick +, −, ×, or ÷ between each variable. × and ÷ are calculated before + and −.
                </p>
              </div>
            </>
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
