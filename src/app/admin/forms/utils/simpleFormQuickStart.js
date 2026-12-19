export function toSimpleAmountInput(raw) {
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

export function validateSimpleQuickStartForm({ displayName, amount, causeIds }) {
  const errors = {};

  const name = String(displayName || "").trim();
  if (!name) errors.displayName = "Enter a form name.";
  else if (name.length < 3) errors.displayName = "Use at least 3 characters.";
  else if (name.length > 80) errors.displayName = "Use 80 characters or fewer.";

  const amountRaw = String(amount ?? "").trim();
  if (!amountRaw) errors.amount = "Enter a one-time amount.";
  else {
    const value = Number(amountRaw.replace(/,/g, ""));
    if (!Number.isFinite(value) || !(value > 0)) errors.amount = "Enter an amount greater than 0.";
  }

  if (!Array.isArray(causeIds) || causeIds.length === 0) errors.causeIds = "Select at least one purpose.";
  else if (causeIds.length > 10) errors.causeIds = "Select no more than 10 purposes.";

  return errors;
}

export function buildSimpleQuickStartPayload({ displayName, amount, causeIds }) {
  const numericAmount = Number(String(amount ?? "").replace(/,/g, "").trim());

  return {
    displayName: String(displayName || "").trim(),
    currency: ["USD"],
    presets: [{ amount: numericAmount, description: "" }],
    defaultAmount: numericAmount,
    causeIds,
  };
}

export function readCreatedSimpleFormId(res) {
  const body = res?.data?.data || res?.data || res || {};
  const form = body?.form && typeof body.form === "object" ? body.form : {};
  return String(form?.id || form?._id || body?.formId || "").trim();
}
