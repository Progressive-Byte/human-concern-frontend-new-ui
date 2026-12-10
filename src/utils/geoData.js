// Country, province and city lists for the address pickers.
//
// The data lives as one small file per country under /geo, so a donor only downloads the country
// they pick. A single global city file would be several megabytes; this way the largest country
// is about 160 KB compressed.
//
// Source: dr5hn/countries-states-cities-database (ODbL 1.0).
// A province with no cities of its own already carries its parent region's cities, so almost
// every province leads to a real city list.

const GEO_BASE = "/geo";

// One request per country per page load, shared promise so two pickers asking at the same time
// never send two requests.
const cache = new Map();

function fetchJson(url) {
  if (!cache.has(url)) {
    const pending = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`geo ${url} failed: ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        cache.delete(url);
        throw err;
      });
    cache.set(url, pending);
  }
  return cache.get(url);
}

// { states: [{ code, name, cities }], allCities?: string[] }
// `allCities` is the whole country's city list, used when a province has none of its own.
export function loadCountryGeo(countryCode) {
  const code = String(countryCode ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return Promise.resolve({ states: [], allCities: [] });
  return fetchJson(`${GEO_BASE}/${code}.json`).then((data) => ({
    states: Array.isArray(data?.states) ? data.states : [],
    allCities: Array.isArray(data?.allCities) ? data.allCities : [],
  }));
}

// The province list as dropdown options.
export function stateOptionsFrom(geo) {
  return (geo?.states ?? []).map((s) => ({ value: s.code, label: s.name }));
}

// Cities for one province. A province without its own list falls back to the country's list, so
// the dropdown is never empty for a country that has city data at all.
export function cityOptionsFrom(geo, stateCode) {
  const state = (geo?.states ?? []).find((s) => s.code === stateCode);
  const cities = state && state.cities?.length ? state.cities : (geo?.allCities ?? []);
  return cities.map((name) => ({ value: name, label: name }));
}

// Province name from its code, for the value the form stores.
export function stateNameFromCode(geo, stateCode) {
  const state = (geo?.states ?? []).find((s) => s.code === stateCode);
  return state ? state.name : "";
}

// Province code from a stored name. The stored name may carry the "(district)" suffix the picker
// adds to tell two same-named provinces apart, so the bare name is matched too.
export function stateCodeFromName(geo, stateName) {
  const wanted = String(stateName ?? "").trim().toLowerCase();
  if (!wanted) return "";
  const list = geo?.states ?? [];
  const exact = list.find((s) => s.name.toLowerCase() === wanted);
  if (exact) return exact.code;
  const bare = wanted.replace(/\s*\([^)]*\)\s*$/, "").trim();
  const loose = list.find((s) => s.name.toLowerCase().replace(/\s*\([^)]*\)\s*$/, "").trim() === bare);
  return loose ? loose.code : "";
}
