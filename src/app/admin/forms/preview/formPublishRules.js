import { getAdminFormGoalsDates } from "@/services/admin";

/** Client-side publish checks that the server review does not cover. */
export async function checkSavedGiftRules(formId) {
  if (!formId) return { ok: true };
  try {
    const res = await getAdminFormGoalsDates(formId);
    const goals = res?.data?.goalsDates || res?.data?.data?.goalsDates || res?.data?.data || res?.data || {};
    const oneTime = goals.allowOneTimeDonations === undefined ? true : Boolean(goals.allowOneTimeDonations);
    const recurring = Boolean(goals.allowRecurringDonations);

    if (!oneTime && !recurring) {
      return { ok: false, error: "Turn on one-time or recurring donations." };
    }
    if (recurring) {
      const presets = Array.isArray(goals.recurringPresets) ? goals.recurringPresets : [];
      if (!presets.some((preset) => preset?.enabled !== false)) {
        return { ok: false, error: "Turn on at least one recurring preset, or turn off monthly donations." };
      }
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}
