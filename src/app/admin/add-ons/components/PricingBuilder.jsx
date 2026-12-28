import { useId, useState } from "react";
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

const OPERATOR_LABELS = Object.fromEntries(OPERATORS.map((operator) => [operator.value, operator.label]));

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

function buildReadableFormula(tokens, operators) {
  return tokens
    .map((token, index) => {
      if (index === 0) return token.key;
      return `${OPERATOR_LABELS[operators[index - 1]] || "×"} ${token.key}`;
    })
    .join(" ");
}

function alignOperators(operators, tokenCount) {
  const needed = Math.max(0, tokenCount - 1);
  const next = Array.isArray(operators) ? operators.slice(0, needed) : [];
  while (next.length < needed) next.push("*");
  return next;
}

function VariableRow({
  input,
  index,
  operator,
  previousToken,
  token,
  onOperatorChange,
  onChange,
  onRemove,
}) {
  const idPrefix = useId();
  const keyId = `${idPrefix}-key`;
  const labelId = `${idPrefix}-label`;
  const operatorId = `${idPrefix}-operator`;

  return (
    <div className="grid grid-cols-1 gap-3 border-t border-border px-3 py-3 sm:grid-cols-[92px_minmax(0,1fr)_minmax(0,1fr)_36px] sm:items-start">
      <div className="space-y-1.5">
        <Label htmlFor={operatorId} className="text-xs text-muted-foreground">Operator</Label>
        <select
          id={operatorId}
          aria-label={`Operator between ${previousToken.label} and ${token.label}`}
          value={operator || "*"}
          disabled={previousToken.missing || token.missing}
          onChange={(e) => onOperatorChange(e.target.value)}
          className="h-11 w-full cursor-pointer rounded-md border border-input bg-background px-2 text-base font-mono disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:text-sm"
        >
          {OPERATORS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={keyId} className="text-xs">Variable name <span className="text-destructive">*</span></Label>
        <Input
          id={keyId}
          value={String(input?.key || "")}
          onChange={(e) => onChange({ ...input, key: e.target.value })}
          placeholder="e.g. persons"
          className="h-11 sm:h-9"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={labelId} className="text-xs">Shown to donor <span className="text-destructive">*</span></Label>
        <Input
          id={labelId}
          value={String(input?.label || "")}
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
  const formulaSummary = buildReadableFormula(tokens, operators);

  return (
    <div className="space-y-4 rounded-xl bg-muted/30 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm font-semibold text-foreground">Pricing</div>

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
        <div className="space-y-3 border-t border-border/60 pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-foreground">Formula</div>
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

          <div className="overflow-hidden rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between gap-3 bg-muted/40 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-sm font-medium text-foreground">Base amount</span>
                <span className="font-mono text-[10px] text-muted-foreground">baseUnitAmount</span>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                {String(baseUnitAmount ?? "").trim() || "0"}
              </span>
            </div>

            {inputs.length === 0 ? (
              <div className="border-t border-border px-3 py-5 text-center text-xs text-muted-foreground">
                Add a variable to start the formula.
              </div>
            ) : (
              inputs.map((inp, idx) => {
                const previousToken = tokens[idx];
                const token = tokens[idx + 1];
                return (
                  <VariableRow
                    key={idx}
                    input={inp}
                    index={idx}
                    operator={operators[idx] || "*"}
                    previousToken={previousToken}
                    token={token}
                    onOperatorChange={(nextOperator) => {
                      const nextOperators = [...operators];
                      nextOperators[idx] = nextOperator;
                      setOperatorsDraft(nextOperators);
                      onChangePricing?.({
                        ...p,
                        formula: buildChainFormula(tokens, nextOperators),
                      });
                    }}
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
                );
              })
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Formula</span>
            <code className="break-all rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground">
              {formulaSummary}
            </code>
          </div>
          {inputs.length > 0 ? (
            <p className="text-xs text-muted-foreground">× and ÷ are calculated before + and −.</p>
          ) : null}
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
