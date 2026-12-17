export const CURRENCY_SYMBOLS = {
  USD: "$", GBP: "£", EUR: "€", CAD: "CA$", AUD: "A$", NZD: "NZ$",
  SGD: "S$", HKD: "HK$", CHF: "CHF", JPY: "¥", NOK: "kr", SEK: "kr", DKK: "kr",
};

export const cardField =
  "min-h-11 w-full rounded-md border border-[#dddddd] bg-white px-3 text-[0.9375rem] text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a] focus:border-[#e32226]";

export function symbolFor(code) {
  return CURRENCY_SYMBOLS[String(code || "").toUpperCase()] || String(code || "$");
}

export function money(value, symbol) {
  return `${symbol}${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function money2(value, symbol) {
  return `${symbol}${Number(value || 0).toFixed(2)}`;
}

export function toAmount(raw) {
  const n = Number(String(raw ?? "").replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function idOf(item) {
  return String(item?.id || item?._id || "");
}

export function normalizePresets(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({ amount: toAmount(row?.amount), description: String(row?.description || "").trim() }))
    .filter((row) => row.amount > 0);
}

export function addOnPrice(addOn) {
  const pricing = addOn?.pricing || {};
  const base = pricing.type === "formula" ? pricing.baseUnitAmount ?? addOn?.amount ?? 0 : addOn?.amount ?? 0;
  return Number(base) || 0;
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function noteKey(note, index) {
  return String(note?.key || note?.id || note?._id || `note-${index}`);
}
