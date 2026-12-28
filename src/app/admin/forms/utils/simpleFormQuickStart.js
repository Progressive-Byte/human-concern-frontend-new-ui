export function parseSimpleGoalAmount(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return null;
  const value = Number(text.replace(/,/g, ""));
  return Number.isFinite(value) && value > 0 ? value : NaN;
}

export function validateSimpleQuickStartForm({ displayName, causeIds, goalAmount }) {
  const errors = {};

  const name = String(displayName || "").trim();
  if (!name) errors.displayName = "Enter a form name.";
  else if (name.length < 3) errors.displayName = "Use at least 3 characters.";
  else if (name.length > 80) errors.displayName = "Use 80 characters or fewer.";

  if (String(goalAmount ?? "").trim() && Number.isNaN(parseSimpleGoalAmount(goalAmount))) {
    errors.goalAmount = "Enter a goal greater than 0.";
  }

  if (!Array.isArray(causeIds) || causeIds.length === 0) errors.causeIds = "Select at least one purpose.";
  else if (causeIds.length > 10) errors.causeIds = "Select no more than 10 purposes.";

  return errors;
}

export function buildSimpleQuickStartPayload({ displayName, causeIds, goalAmount }) {
  const parsedGoal = parseSimpleGoalAmount(goalAmount);
  return {
    displayName: String(displayName || "").trim(),
    currency: ["USD"],
    causeIds,
    goalAmount: Number.isFinite(parsedGoal) && parsedGoal > 0 ? parsedGoal : null,
  };
}

export function readCreatedSimpleFormId(res) {
  const body = res?.data?.data || res?.data || res || {};
  const form = body?.form && typeof body.form === "object" ? body.form : {};
  return String(form?.id || form?._id || body?.formId || "").trim();
}
