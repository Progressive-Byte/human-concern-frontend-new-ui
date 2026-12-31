import { evaluateAddOnFormula, tokenizeAddOnFormula } from "@/utils/addOnFormula";

export const OPERATOR_LABELS = { "+": "+", "-": "−", "*": "×", "/": "÷", "(": "(", ")": ")" };

const BASE_KEY = "baseUnitAmount";
const MAX_FORMULA_LENGTH = 500;

let lastId = 0;

// Also used as a variable name in the price test, so it must look like one.
function nextId() {
  lastId += 1;
  return `v${lastId}`;
}

export const createVariable = (key = "", label = "") => ({ id: nextId(), key, label });

/*
  A block is { id, kind, value }:
  - base: the add-on amount
  - variable: `value` is the variable's id, so renaming a variable keeps its blocks
  - number: only from a saved formula, the canvas does not offer it
  - symbol: + - * / ( )
  - unknown: a name in a saved formula that is no longer a variable
*/
export const createBlock = (kind, value = "") => ({ id: nextId(), kind, value });

export const emptyPricing = () => ({ inputs: [], blocks: [] });

export function pricingFromAddOn(pricing) {
  const inputs = (Array.isArray(pricing?.inputs) ? pricing.inputs : []).map((input) =>
    createVariable(String(input?.key || ""), String(input?.label || ""))
  );
  const blocks = (tokenizeAddOnFormula(pricing?.formula) || []).map((token) => {
    if (token === BASE_KEY) return createBlock("base");
    if (OPERATOR_LABELS[token]) return createBlock("symbol", token);
    if (/^\d/.test(token)) return createBlock("number", token);
    const variable = inputs.find((input) => input.key === token);
    return variable ? createBlock("variable", variable.id) : createBlock("unknown", token);
  });
  return { inputs, blocks };
}

export function variableLabel(input, index) {
  return String(input?.key || "").trim() || `Variable ${index + 1}`;
}

/** Both required boxes are filled, so the variable can be used on the canvas. */
export function isVariableComplete(input) {
  return Boolean(String(input.key || "").trim() && String(input.label || "").trim());
}

export function blockLabel(block, inputs) {
  if (block.kind === "base") return "Base amount";
  if (block.kind === "symbol") return OPERATOR_LABELS[block.value];
  if (block.kind === "number" || block.kind === "unknown") return block.value;
  const index = inputs.findIndex((input) => input.id === block.value);
  return variableLabel(inputs[index], index);
}

function joinBlocks(blocks, variableName) {
  return blocks
    .map((block) => {
      if (block.kind === "base") return BASE_KEY;
      if (block.kind === "variable") return variableName(block.value);
      return block.value;
    })
    .join(" ");
}

export function blocksToFormula({ blocks, inputs }) {
  return joinBlocks(blocks, (id) => String(inputs.find((input) => input.id === id)?.key || "").trim());
}

/** The first thing wrong with the formula: { message, blockId }, or null when it is ready. */
export function findFormulaProblem({ blocks, inputs }) {
  if (!blocks.length) return { message: "Put blocks on the canvas to make the formula." };

  const label = (block) => blockLabel(block, inputs);
  let needsValue = true;
  let openBrackets = 0;
  let previous = null;

  for (const block of blocks) {
    const symbol = block.kind === "symbol" ? block.value : "";
    const problem = (message) => ({ message, blockId: block.id });

    if (block.kind === "unknown") return problem(`"${block.value}" is not a variable. Remove this block.`);

    if (!symbol || symbol === "(") {
      if (!needsValue) return problem(`Add +, −, × or ÷ between ${label(previous)} and ${label(block)}.`);
      if (symbol === "(") openBrackets += 1;
      else needsValue = false;
    } else if (needsValue && symbol !== "-") {
      // A minus is allowed here: it makes the next value negative.
      return problem(
        previous
          ? `Add a variable between ${label(previous)} and ${label(block)}.`
          : `The formula cannot start with ${label(block)}.`
      );
    } else if (symbol === ")") {
      if (!openBrackets) return problem("This ) has no ( before it.");
      openBrackets -= 1;
    } else {
      needsValue = true;
    }
    previous = block;
  }

  if (needsValue) return { message: "Add a variable at the end.", blockId: previous.id };
  if (openBrackets) return { message: "Add a ) to close the (." };

  const incompleteIndex = inputs.findIndex((input) => !isVariableComplete(input));
  if (incompleteIndex >= 0) {
    return { message: `Fill in both boxes of variable ${incompleteIndex + 1} to use it here.` };
  }

  const unusedIndex = inputs.findIndex(
    (input) => !blocks.some((block) => block.kind === "variable" && block.value === input.id)
  );
  if (unusedIndex >= 0) {
    return { message: `${variableLabel(inputs[unusedIndex], unusedIndex)} is not in the formula. Add it or delete it.` };
  }
  if (blocksToFormula({ blocks, inputs }).length > MAX_FORMULA_LENGTH) {
    return { message: "The formula is too long. Use fewer blocks." };
  }
  return null;
}

/** The price for sample values. Uses variable ids, so two variables with the same name do not mix. */
export function testFormula({ blocks, inputs, baseAmount, samples }) {
  const vars = { [BASE_KEY]: baseAmount };
  for (const input of inputs) vars[input.id] = Number(samples[input.id] ?? 1);
  return evaluateAddOnFormula({ formula: joinBlocks(blocks, (id) => id), vars });
}
