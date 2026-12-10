import { apiRequest } from "@/services/api";

/*
  The visitor's country, detected by the server from the proxy header
  (cf-ipcountry by default) and returned by the same endpoint the language
  chooser already calls. We read it once per session and cache it, so the
  donation form can fill the country and phone code without a second request
  or a third-party call.

  It resolves to an ISO-2 code such as "US", or "" when nothing is known.
  A failure is not an error: the donor simply picks the country themselves.
*/

const CACHE_KEY = "hc_detected_country";

let pending = null;

export function getDetectedCountry() {
  if (typeof window === "undefined") return Promise.resolve("");

  let cached = "";
  try {
    cached = sessionStorage.getItem(CACHE_KEY) || "";
  } catch {
    cached = "";
  }
  if (cached) return Promise.resolve(cached);

  if (pending) return pending;

  pending = (async () => {
    try {
      const res = await apiRequest("settings/detect-language", { cache: "no-store" });
      const iso = String(res?.data?.country || "").trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(iso)) return "";
      try {
        sessionStorage.setItem(CACHE_KEY, iso);
      } catch {
        // A blocked storage just means we ask again next page.
      }
      return iso;
    } catch {
      return "";
    } finally {
      pending = null;
    }
  })();

  return pending;
}
