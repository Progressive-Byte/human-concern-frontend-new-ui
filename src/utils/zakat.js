import { fromCents, toCents } from "@/utils/money";

/* Zakat is one fortieth of the net wealth, once it reaches the nisab. */
export const ZAKAT_RATE = 0.025;
export const ZAKAT_CURRENCY = "USD";

/* Weight of the nisab in grams. */
export const NISAB_GRAMS = { gold: 87.48, silver: 612.36 };

/*
  Starting metal prices in USD per gram. The donor can change them on the page.
  When you update a price, update the date too.
*/
export const DEFAULT_PRICES = { gold: "114.43", silver: "1.33" };
export const PRICES_DATE = "30 Dec 2026";

export const ASSET_KEYS = ["cash", "gold", "silver", "business", "shares", "retirement", "other"];

const moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: ZAKAT_CURRENCY });

export function formatMoney(value) {
  return moneyFormat.format(value);
}

/* Keeps digits and the first dot only. */
export function cleanAmountInput(value) {
  const [whole, ...decimals] = String(value).replace(/[^0-9.]/g, "").split(".");
  return decimals.length ? `${whole}.${decimals.join("")}` : whole;
}

function toAmount(value) {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function getNisab(metal, prices) {
  return fromCents(toCents(NISAB_GRAMS[metal] * toAmount(prices[metal])));
}

export function calculateZakat({ values, prices, metal }) {
  const assets = fromCents(ASSET_KEYS.reduce((sum, key) => sum + toCents(toAmount(values[key])), 0));
  const debts = toAmount(values.debts);
  const net = Math.max(0, fromCents(toCents(assets) - toCents(debts)));
  const nisab = getNisab(metal, prices);
  const reachesNisab = nisab > 0 && net >= nisab;
  const due = reachesNisab ? fromCents(toCents(net * ZAKAT_RATE)) : 0;

  return { assets, debts, net, nisab, reachesNisab, due };
}
