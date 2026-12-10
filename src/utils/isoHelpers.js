import { Country } from "country-state-city";

const ISO3_TO_ISO2 = {
  USA: "US", GBR: "GB", CAN: "CA", AUS: "AU", ARE: "AE",
  IND: "IN", PAK: "PK", BGD: "BD", NZL: "NZ", DEU: "DE",
  FRA: "FR", SAU: "SA", QAT: "QA", KWT: "KW", TUR: "TR",
};

// Resolves any country spelling a form may hold (name, ISO2, ISO3) to its ISO2 code.
// Country-level data is complete, so this keeps using the bundled list.
export function resolveCountryIso(value) {
  if (!value) return null;
  const all = Country.getAllCountries();
  const upper = value.toUpperCase();
  return (
    all.find((c) => c.name === value)?.isoCode ||
    all.find((c) => c.isoCode === upper)?.isoCode ||
    all.find((c) => c.isoCode === ISO3_TO_ISO2[upper])?.isoCode ||
    all.find((c) => c.name.toLowerCase() === value.toLowerCase())?.isoCode ||
    null
  );
}
