import { getUserScheduleEditForm } from "@/services/donationService";

export async function openScheduleEditSession(scheduleId, router) {
  const res = await getUserScheduleEditForm(scheduleId);
  const d = res?.data?.data || res?.data || {};

  const form = d.form || {};
  const currency = String(d.currency || "USD");
  const selectedCauseIds = Array.isArray(d.selectedCauseIds) ? d.selectedCauseIds : [];
  const causes = Array.isArray(d.causes) ? d.causes : [];
  const availableCauses = Array.isArray(d.availableCauses) ? d.availableCauses : [];
  const availableAddOns = Array.isArray(d.availableAddOns) ? d.availableAddOns : [];
  const addons = Array.isArray(d.addons?.items) ? d.addons.items : [];
  const tip = d.tip || {};
  const constraints = d.constraints || {};
  const goalsDates = d.goalsDates || {};
  const editableSchedule = d.editableSchedule || {};
  const scheduleType = String(editableSchedule.scheduleType || "specific_dates");
  const rawConfig = editableSchedule.scheduleConfig || {};
  const dates = Array.isArray(rawConfig.dates) ? rawConfig.dates : [];

  /*
    The API already returns BASE amounts here — it strips the tip and add-ons from every row
    before building `editableSchedule`. Subtracting them again would eat into the donor's real
    per-payment amount. `addonsTotal` is still needed below for the rest of the edit context.
  */
  const addonsTotal = addons.reduce((sum, a) => sum + Number(a.amount || 0), 0);
  const baseAmounts = dates.map((dt) => {
    const raw = Number(dt.amount || 0);
    return Math.round(Math.max(0, raw) * 100) / 100;
  });

  const datesList = dates.map((dt) => String(dt.date));
  const amountTier = baseAmounts.length > 0 ? baseAmounts[0] : 0;
  const splitMode = d.howToSplit === "divide" ? "divide" : "repeat";

  // In repeat mode, amounts equal to amountTier are the default — not true per-date overrides.
  // Loading them as overrides would cause new dates to use a wrong "total" as their default
  // when the donor changes the amount. Only store genuinely custom per-date amounts.
  const dateAmounts = {};
  dates.forEach((dt, i) => {
    if (dt.date) {
      const key = String(dt.date).split("T")[0];
      const amount = baseAmounts[i];
      if (splitMode !== "repeat" || amount !== amountTier) {
        dateAmounts[key] = amount;
      }
    }
  });

  // In repeat mode the amount field shows the per-payment amount (amountTier), not a running
  // total — so donorAmount mirrors amountTier. In divide mode it shows the total to be split.
  const totalBaseAmount = Math.round(baseAmounts.reduce((sum, a) => sum + a, 0) * 100) / 100;
  const donorAmount = splitMode === "divide" ? totalBaseAmount : amountTier;
  const allBaseAmounts = Object.values(dateAmounts);
  const hasVaryingAmounts =
    allBaseAmounts.length > 0 && allBaseAmounts.some((a) => a !== allBaseAmounts[0]);

  // Track which dates came pre-filled from the API (have a transactionId).
  // removed:false = date is still selected; removed:true = donor deselected it.
  const prefillDateMap = {};
  if (scheduleType === "specific_dates") {
    dates.forEach((dt) => {
      if (dt.date && dt.transactionId) {
        prefillDateMap[String(dt.date).split("T")[0]] = {
          transactionId: String(dt.transactionId),
          removed: false,
        };
      }
    });
  }

  const scheduleConfig =
    scheduleType === "date_range"
      ? {
          startDate: rawConfig.startDate || "",
          endDate: rawConfig.endDate || "",
          frequency: rawConfig.frequency || "daily",
          ...(rawConfig.frequency === "weekly" &&
          Array.isArray(rawConfig.daysOfWeek) &&
          rawConfig.daysOfWeek.length
            ? { daysOfWeek: rawConfig.daysOfWeek }
            : {}),
          dateAmounts,
        }
      : { dates: datesList, dateAmounts };
  const addOnBreakdown = addons.map((a) => ({
    id: String(a.addOnId || ""),
    name: String(a.name || ""),
    iconEmoji: String(a.iconEmoji || ""),
    amount: Number(a.amount || 0),
    values: a.inputValues || {},
  }));

  const suggestedAmounts = Array.isArray(d.suggestedAmounts)
    ? d.suggestedAmounts
        .map((s) => Number(s?.value ?? s))
        .filter((n) => Number.isFinite(n) && n > 0)
    : [];

  const campaignData = {
    id: String(form.formId || ""),
    name: String(form.name || ""),
    suggestedAmounts,
    causes: availableCauses.map((c) => ({
      id: String(c.causeId || ""),
      name: String(c.label || ""),
      description: "",
      iconEmoji: "",
      zakatEligible: false,
    })),
    addOns: availableAddOns.map((a) => ({
      id: String(a.addOnId || ""),
      name: String(a.name || ""),
      iconEmoji: String(a.iconEmoji || ""),
      amount: Number(a.amount || 0),
      pricing: a.pricing || { type: "fixed" },
    })),
    goalsDates: {
      allowRecurringDonations: constraints.allowRecurring !== false,
      minimumDonation: Number(constraints.minimumDonation || 1),
      maximumDonation: Number(constraints.maximumDonation || 999999),
      enableTipping: tip.enabled !== false,
      recurringPresets: Array.isArray(goalsDates.recurringPresets)
        ? goalsDates.recurringPresets
        : [],
      customNotes: [],
      showGlobalNote: false,
    },
  };
  sessionStorage.setItem("campaignData", JSON.stringify(campaignData));

  sessionStorage.setItem(
    "hc_schedule_edit",
    JSON.stringify({
      scheduleId: String(d.scheduleId || scheduleId),
      isEditMode: true,
      scheduleVersion: Number(d.scheduleVersion || 1),
      prefillDateMap,
      rawData: d,
    }),
  );

  sessionStorage.removeItem("hc_donation_done");
  sessionStorage.setItem(
    "hc_donation",
    JSON.stringify({
      campaign: String(form.slug || ""),
      campaignId: String(form.formId || ""),
      campaignTitle: String(form.name || ""),
      currency,
      causeIds: selectedCauseIds,
      causes: causes.map((c) => String(c.label || "")),
      isRamadan: false,
      paymentType: "recurring",
      scheduleType,
      scheduleConfig,
      frequency: scheduleType === "date_range" ? rawConfig.frequency || "daily" : undefined,
      splitMode,
      amountTier,
      donorAmount,
      amount: String(amountTier),
      installmentCount: dates.length,
      perDateTotal:
        scheduleType === "specific_dates" && hasVaryingAmounts ? donorAmount : undefined,
      addOnsTotal: addonsTotal,
      addOnBreakdown,
      tipPct: Number(tip.platformTipPercent || 0),
      customTipAmount: tip.platformTipAmount ? String(tip.platformTipAmount) : "",
      maxStep: 1,
      submitted: false,
      donorMessage: "",
      anonymous: false,
      paymentMethod: "card",
    }),
  );

  const slug = String(form.slug || "");
  router.push(slug ? `/${slug}/1` : "/donate/1");
}
