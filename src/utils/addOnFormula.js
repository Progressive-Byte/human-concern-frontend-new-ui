const OPERATOR_LABELS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

export function tokenizeAddOnFormula(formula) {
  const tokens = [];
  const src = String(formula || "");
  const re = /\s*([A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|[()+\-*/])\s*/gy;
  let lastGood = 0;
  let match;
  while ((match = re.exec(src))) {
    tokens.push(match[1]);
    lastGood = re.lastIndex;
  }
  if (lastGood !== src.length) return null;
  return tokens;
}

function toRpn(tokens) {
  const out = [];
  const stack = [];
  const precedence = { "u-": 3, "*": 2, "/": 2, "+": 1, "-": 1 };
  const rightAssoc = new Set(["u-"]);
  const isOperator = (token) => Object.prototype.hasOwnProperty.call(precedence, token);
  let prev = null;

  for (const token of tokens) {
    const isIdentifier = /^[A-Za-z_]/.test(token);
    const isNumber = /^\d/.test(token);
    if (isIdentifier || isNumber) {
      out.push(token);
      prev = "value";
      continue;
    }
    if (token === "(") {
      stack.push(token);
      prev = "(";
      continue;
    }
    if (token === ")") {
      while (stack.length && stack[stack.length - 1] !== "(") out.push(stack.pop());
      if (!stack.length) return null;
      stack.pop();
      prev = ")";
      continue;
    }
    if (["+", "-", "*", "/"].includes(token)) {
      let op = token;
      if (op === "-" && (prev === null || prev === "(" || prev === "op")) op = "u-";
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (top === "(" || !isOperator(top)) break;
        const shouldPop = rightAssoc.has(op) ? precedence[top] > precedence[op] : precedence[top] >= precedence[op];
        if (!shouldPop) break;
        out.push(stack.pop());
      }
      stack.push(op);
      prev = "op";
      continue;
    }
    return null;
  }

  while (stack.length) {
    const top = stack.pop();
    if (top === "(" || top === ")") return null;
    out.push(top);
  }
  return out;
}

function evaluateRpn({ rpn, vars }) {
  const stack = [];
  for (const token of rpn) {
    if (/^\d/.test(token)) {
      stack.push(Number(token));
      continue;
    }
    if (/^[A-Za-z_]/.test(token)) {
      if (!Object.prototype.hasOwnProperty.call(vars, token)) return null;
      const value = vars[token];
      if (typeof value !== "number" || !Number.isFinite(value)) return null;
      stack.push(value);
      continue;
    }
    if (token === "u-") {
      if (stack.length < 1) return null;
      stack.push(-stack.pop());
      continue;
    }
    if (["+", "-", "*", "/"].includes(token)) {
      if (stack.length < 2) return null;
      const b = stack.pop();
      const a = stack.pop();
      if (token === "+") stack.push(a + b);
      if (token === "-") stack.push(a - b);
      if (token === "*") stack.push(a * b);
      if (token === "/") stack.push(a / b);
      continue;
    }
    return null;
  }
  if (stack.length !== 1) return null;
  const result = stack[0];
  return Number.isFinite(result) ? result : null;
}

export function evaluateAddOnFormula({ formula, vars }) {
  const tokens = tokenizeAddOnFormula(formula);
  if (!tokens) return null;
  const rpn = toRpn(tokens);
  if (!rpn) return null;
  return evaluateRpn({ rpn, vars: vars || {} });
}

function getAddOnVars(addOn, inputValues) {
  const pricing = addOn?.pricing && typeof addOn.pricing === "object" ? addOn.pricing : {};
  const base = Number(pricing.baseUnitAmount ?? addOn?.amount ?? 0) || 0;
  const vars = { baseUnitAmount: base };
  for (const input of Array.isArray(pricing.inputs) ? pricing.inputs : []) {
    const key = String(input?.key || "").trim();
    if (!key) continue;
    const raw = inputValues?.[key] ?? input?.defaultValue ?? 1;
    const value = Number(raw);
    vars[key] = Number.isFinite(value) ? value : 0;
  }
  return { vars, base };
}

export function calculateAddOnAmount(addOn, inputValues) {
  const pricing = addOn?.pricing;
  const flatAmount = Number(addOn?.amount ?? 0) || 0;
  if (!pricing || pricing.type === "fixed") return flatAmount;

  if (pricing.type === "formula") {
    const { vars, base } = getAddOnVars(addOn, inputValues);
    const formula = String(pricing.formula || "").trim();
    if (!formula) return base;
    const result = evaluateAddOnFormula({ formula, vars });
    if (result === null || !Number.isFinite(result)) {
      return base || flatAmount;
    }
    const clamped = Math.round(result * 100) / 100;
    return clamped < 0 ? 0 : clamped;
  }

  return flatAmount;
}

export function buildAddOnFormulaLabel(addOn, inputValues, sym = "$") {
  const pricing = addOn?.pricing;
  const formula = String(pricing?.formula || "").trim();
  if (!formula) return null;
  const tokens = tokenizeAddOnFormula(formula);
  if (!tokens?.length) return null;

  const { vars, base } = getAddOnVars(addOn, inputValues);
  const inputs = Array.isArray(pricing?.inputs) ? pricing.inputs : [];

  return tokens
    .map((token) => {
      if (/^[A-Za-z_]/.test(token)) {
        if (token === "baseUnitAmount") return `${sym}${base}`;
        const input = inputs.find((item) => String(item?.key || "").trim() === token);
        if (!input) return token;
        const value = vars[token] ?? 1;
        const label = String(input.label || token).trim().toLowerCase();
        return `${value} ${label}`;
      }
      if (OPERATOR_LABELS[token]) return OPERATOR_LABELS[token];
      return token;
    })
    .join(" ");
}
