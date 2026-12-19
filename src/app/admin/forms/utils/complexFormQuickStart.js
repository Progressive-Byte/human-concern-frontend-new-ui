export const SPECIAL_TYPES = [
  { value: "ramadan", label: "Ramadan Campaign", hint: "Extra requirements apply" },
  { value: "qurbani", label: "Qurbani Campaign", hint: "Coming soon", disabled: true },
  { value: "other", label: "Other Special Campaign", hint: "Coming soon", disabled: true },
];

export function readFormItems(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

export function isActiveCategory(cat) {
  const status = String(cat?.status || "").trim().toLowerCase();
  if (!status) return true;
  return status === "active";
}

export function readCreatedFormId(res) {
  return String(
    res?.data?.formId ||
      res?.data?.id ||
      res?.data?.data?.formId ||
      res?.data?.data?.id ||
      res?.formId ||
      res?.id ||
      ""
  ).trim();
}

export function validateQuickStartForm({
  displayName = "",
  shortDescription = "",
  campaignType = "",
  categoryIds = [],
  startAt = "",
  endAt = "",
}) {
  const errors = {};

  const name = String(displayName).trim();
  if (!name) errors.displayName = "Enter a display name.";
  else if (name.length < 3) errors.displayName = "Use at least 3 characters.";
  else if (name.length > 80) errors.displayName = "Use 80 characters or fewer.";

  const short = String(shortDescription).trim();
  if (!short) errors.shortDescription = "Enter a short description.";
  else if (short.length > 200) errors.shortDescription = "Use 200 characters or fewer.";

  if (!["normal", "ramadan"].includes(campaignType)) errors.campaignType = "Choose a campaign type.";
  if (!categoryIds.length) errors.categoryIds = "Choose at least one category.";
  else if (categoryIds.length > 10) errors.categoryIds = "Choose no more than 10 categories.";

  const start = String(startAt || "").trim();
  if (!start) errors.startAt = "Choose a start date.";
  else if (Number.isNaN(Date.parse(start))) errors.startAt = "Enter a valid date.";

  const end = String(endAt || "").trim();
  if (end) {
    if (Number.isNaN(Date.parse(end))) errors.endAt = "Enter a valid date.";
    else if (!errors.startAt) {
      const s = new Date(Date.parse(start));
      const e = new Date(Date.parse(end));
      if (!(s.getTime() < e.getTime())) errors.endAt = "End date must be after the start date.";
    }
  }

  return errors;
}

export function buildQuickStartBasicsPayload({
  internalCampaignId,
  displayName,
  shortDescription,
  campaignType,
  categoryIds,
}) {
  return {
    internal: {
      campaignId: internalCampaignId,
      shortDescription: String(shortDescription || "").trim(),
    },
    public: {
      displayName: String(displayName || "").trim(),
      campaignType,
      categoryIds,
    },
  };
}

export function buildQuickStartGoalsPayload({ startAt, endAt }) {
  return {
    startAt,
    endAt: endAt || null,
  };
}
