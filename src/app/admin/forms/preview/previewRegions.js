function stable(value) {
  try {
    return JSON.stringify(value ?? null);
  } catch {
    return null;
  }
}

function changed(previous, next) {
  return stable(previous) !== stable(next);
}

/**
 * Maps the preview data fields that changed to the on-screen blocks they affect.
 * Used by the admin live preview to show an "Updating" skeleton on the exact spot.
 */
export function getChangedPreviewRegions(previous, next) {
  const regions = new Set();
  if (!previous || !next) return regions;

  const prevGoals = previous.goalsDates ?? {};
  const nextGoals = next.goalsDates ?? {};

  const amountChanged =
    changed(previous.currenciesWithRates, next.currenciesWithRates) ||
    changed(previous.suggestedAmounts, next.suggestedAmounts) ||
    changed(previous.suggestedAmountsData, next.suggestedAmountsData) ||
    changed(prevGoals.minimumDonation, nextGoals.minimumDonation) ||
    changed(prevGoals.maximumDonation, nextGoals.maximumDonation);
  if (amountChanged) regions.add("amount");

  if (changed(prevGoals.enableTipping, nextGoals.enableTipping)) regions.add("tipping");

  const oneTimeChanged = changed(prevGoals.allowOneTimeDonations, nextGoals.allowOneTimeDonations);
  const recurringModeChanged = changed(prevGoals.allowRecurringDonations, nextGoals.allowRecurringDonations);
  if (
    oneTimeChanged ||
    recurringModeChanged ||
    changed(prevGoals.allowRecurringSplit, nextGoals.allowRecurringSplit) ||
    changed(prevGoals.allowCustomRecurringSchedule, nextGoals.allowCustomRecurringSchedule) ||
    changed(prevGoals.recurringPresets, nextGoals.recurringPresets) ||
    changed(prevGoals.endAt, nextGoals.endAt)
  ) {
    regions.add("recurring");
  }
  if (oneTimeChanged || recurringModeChanged) regions.add("amount");

  if (changed(previous.causes, next.causes)) regions.add("causes");
  if (changed(previous.addOns, next.addOns)) regions.add("addons");

  if (changed(prevGoals.customNotes, nextGoals.customNotes)) regions.add("notes");

  if (changed(prevGoals.allowAnonymousDonations, nextGoals.allowAnonymousDonations)) {
    regions.add("anonymous");
  }
  if (changed(prevGoals.showGlobalNote, nextGoals.showGlobalNote)) {
    regions.add("notes");
  }

  const prevDisplay = previous.display ?? {};
  const nextDisplay = next.display ?? {};
  if (
    changed(prevDisplay.marketingConsentMode, nextDisplay.marketingConsentMode) ||
    changed(prevDisplay.marketingConsentText, nextDisplay.marketingConsentText)
  ) {
    regions.add("marketing");
  }
  const withoutMarketing = (display) => {
    const out = { ...(display || {}) };
    delete out.marketingConsentMode;
    delete out.marketingConsentText;
    return out;
  };
  if (changed(withoutMarketing(prevDisplay), withoutMarketing(nextDisplay))) {
    regions.add("details");
  }

  if (changed(prevGoals.paymentMethods, nextGoals.paymentMethods)) regions.add("payment");

  return regions;
}

/**
 * Preview region id -> builder collapsible section key.
 * Used by "Edit" badges in the admin preview to jump to the matching panel.
 */
export const PREVIEW_REGION_TO_BUILDER_SECTION = {
  amount: "amount",
  tipping: "amount",
  recurring: "recurring",
  causes: "causes",
  addons: "addons",
  marketing: "marketing",
  notes: "notes",
  anonymous: "details",
  payment: "payment",
};

export function builderSectionForRegion(region) {
  return PREVIEW_REGION_TO_BUILDER_SECTION[String(region || "").trim()] || "";
}
