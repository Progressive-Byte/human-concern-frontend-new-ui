export function validateSimpleQuickStartForm({ displayName, causeIds }) {
  const errors = {};

  const name = String(displayName || "").trim();
  if (!name) errors.displayName = "Enter a form name.";
  else if (name.length < 3) errors.displayName = "Use at least 3 characters.";
  else if (name.length > 80) errors.displayName = "Use 80 characters or fewer.";

  if (!Array.isArray(causeIds) || causeIds.length === 0) errors.causeIds = "Select at least one purpose.";
  else if (causeIds.length > 10) errors.causeIds = "Select no more than 10 purposes.";

  return errors;
}

export function buildSimpleQuickStartPayload({ displayName, causeIds }) {
  return {
    displayName: String(displayName || "").trim(),
    currency: ["USD"],
    causeIds,
  };
}

export function readCreatedSimpleFormId(res) {
  const body = res?.data?.data || res?.data || res || {};
  const form = body?.form && typeof body.form === "object" ? body.form : {};
  return String(form?.id || form?._id || body?.formId || "").trim();
}
