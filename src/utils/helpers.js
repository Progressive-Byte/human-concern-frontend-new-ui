export function formatCurrency(value, currency = "USD", locale = "en-US") {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

/*
  A summary total may span several currencies (e.g. USD and CAD). Those must never be added
  together, so each currency keeps its own figure. Returns one formatted string per currency,
  dropping zero amounts unless nothing is left.
*/
export function currencyTotalsParts(byCurrency, key) {
  const rows = Array.isArray(byCurrency) ? byCurrency : [];
  const parts = rows
    .map((r) => ({
      currency: String(r?.currency || "USD"),
      amount: Number(r?.[key] || 0),
    }))
    .filter((r) => r.amount !== 0)
    .map((r) => formatCurrency(r.amount, r.currency));
  return parts.length ? parts : [formatCurrency(0, "USD")];
}

export function formatDate(value, locale = "en-US") {
  if (!value) return "";
  return new Date(value).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
