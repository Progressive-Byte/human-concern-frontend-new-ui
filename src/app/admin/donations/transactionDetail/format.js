// Shared maths and formatting for the transaction details page. The amount rules are the same
// ones the old breakdown modal used, so the page reports identical figures.

export function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Add-on allocations are charged on top of the gift, so they never count as gift allocations. */
export function splitAllocations(allocations) {
  const list = Array.isArray(allocations) ? allocations : [];
  const gift = list.filter((a) => !(a && (a.isAddOn === true || a.addOnId)));
  const addOns = list.filter((a) => a && (a.isAddOn === true || a.addOnId));
  return { gift, addOns };
}

/**
 * The breakdown figures. `baseAmount` is the gift itself: the sum of its fund allocations, or the
 * charge minus add-ons and tip when the payment carries no allocation rows.
 */
export function computeAmounts(detail) {
  const amounts = detail?.amounts || {};
  const total = toNumber(amounts.total);
  const addonsTotal = toNumber(amounts.addonsTotal);
  const fees = toNumber(amounts.fees);
  const rawTipAmount = toNumber(amounts.tipAmount);
  const baseAmount = toNumber(amounts.baseAmount, Math.max(0, total - addonsTotal - rawTipAmount));
  const derivedTip = Math.max(0, Number((total - baseAmount - addonsTotal).toFixed(2)));
  const tipAmount = rawTipAmount > 0 ? rawTipAmount : derivedTip;
  const netAmount = toNumber(amounts.netAmount, total - fees);

  return { total, baseAmount, addonsTotal, tipAmount, fees, netAmount };
}

/** "2026-01-15 10:20" — dates on this page are read by an admin, so keep them unambiguous. */
export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Clear label + short hint for the payment provider's own transaction ID (the "pi_..." style value). */
export function providerReferenceLabel(provider) {
  const p = String(provider || "").toLowerCase();
  if (p === "stripe") {
    return { label: "Stripe payment ID", hint: "Stripe's unique ID for this payment. Find it in your Stripe dashboard." };
  }
  if (p === "paypal") {
    return { label: "PayPal order ID", hint: "PayPal's unique order ID. Find it in your PayPal dashboard." };
  }
  if (p === "bank_transfer") {
    return { label: "Bank transfer reference", hint: "Reference used to match this payment in the bank." };
  }
  return { label: "Payment provider ID", hint: "Unique ID assigned by the payment provider." };
}

const UTM_KEYS = ["source", "medium", "campaign", "term", "content"];

/** True when any attribution value is present — the card is hidden entirely otherwise. */
export function hasAttribution(donation) {
  const groups = [donation?.utm, donation?.firstTouch];
  const anyUtm = groups.some((u) => u && UTM_KEYS.some((k) => String(u[k] || "").trim()));
  const linkParams = donation?.linkParams || {};
  const anyLink = Object.values(linkParams).some((v) => String(v || "").trim());
  return anyUtm || anyLink || Boolean(String(donation?.source || "").trim());
}

export function utmRows(utm) {
  return UTM_KEYS.filter((k) => String(utm?.[k] || "").trim()).map((k) => ({
    key: k,
    label: k.charAt(0).toUpperCase() + k.slice(1),
    value: String(utm[k]),
  }));
}

export function linkParamRows(linkParams) {
  const params = linkParams && typeof linkParams === "object" ? linkParams : {};
  return Object.entries(params)
    .filter(([, v]) => String(v || "").trim())
    .map(([k, v]) => ({ key: k, label: k, value: String(v) }));
}
