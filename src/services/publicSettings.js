import { apiRequest } from "./api";

let cachedValue = null;
let cachedAt = 0;
let inflight = null;

/** Public `payment/settings` (tips, gateways, keys) shared across the donate steps. */
export function getPublicPaymentSettings({ maxAgeMs = 60000 } = {}) {
  const now = Date.now();
  if (cachedValue && now - cachedAt < maxAgeMs) return Promise.resolve(cachedValue);
  if (inflight) return inflight;

  inflight = apiRequest("payment/settings", { method: "GET" })
    .then((res) => {
      cachedValue = res;
      cachedAt = Date.now();
      return res;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
