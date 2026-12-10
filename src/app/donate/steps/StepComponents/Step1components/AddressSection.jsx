"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Country } from "country-state-city";
import { useDonation } from "@/context/DonationContext";
import { useAuth } from "@/context/AuthContext";
import { useBranding } from "@/context/BrandingContext";
import Field from "@/components/ui/Field";
import CustomDropdown from "@/components/common/CustomDropdown";
import GooglePlacesInput from "@/components/common/GooglePlacesInput";
import { ChevronIcon } from "@/components/common/SvgIcon";
import { resolveCountryIso } from "@/utils/isoHelpers";
import { loadCountryGeo, stateOptionsFrom, cityOptionsFrom, stateNameFromCode, stateCodeFromName } from "@/utils/geoData";
import { countryUsesPostalCode, isValidPostalCode } from "@/utils/postalCode";
import { getDetectedCountry } from "@/utils/detectedCountry";

const AddressSection = ({ setError, addressExpanded, setAddressExpanded, addressManual, setAddressManual }) => {
  const { data, update } = useDonation();
  const { user } = useAuth();
  // null = the key is still loading, '' = loaded and not configured.
  const { googleMapsApiKey } = useBranding();
  /*
    `!key` rather than `=== ""`: the admin preview renders outside BrandingProvider, so the value
    stays null there and the old check reported "key exists" — preview drew a search box that
    could never work. Null, undefined and "" all mean nothing to search with.
  */
  const noKey = !googleMapsApiKey;
  // With no key there is nothing to search, so the full field set is the only usable mode.
  const isManual = addressManual || noKey;

  // Country is the single source of truth for this form. Selecting it writes both
  // `country` (name, used for the address) and `donorCountryCode` (ISO, used for
  // payment processing and tax receipts) so the two can never drift apart.
  const [countryCode, setCountryCode] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [zipTouched, setZipTouched] = useState(false);
  const prefillAttempted = useRef(false);
  // The country detection filled in, so the profile can tell it apart from a donor's own pick.
  const detectedIsoRef = useRef("");

  // Province and city lists for the picked country, fetched once per country.
  const [geo, setGeo] = useState({ states: [], allCities: [] });
  const [geoLoading, setGeoLoading] = useState(false);

  // Latest draft, so the async country lookup never writes over what the donor has typed.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // On mount only: an address that is already filled (draft or profile prefill) starts
  // collapsed. Deliberately NOT reactive — watching addressLine1/city here collapsed the
  // section the instant the donor typed the first character into an empty one.
  useEffect(() => {
    if (data.addressLine1?.trim() || data.city?.trim()) setAddressExpanded(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const existing = resolveCountryIso(data.donorCountryCode) || resolveCountryIso(data.country);
    // What the account says the country is. This always has the last word.
    const fromUser = resolveCountryIso(user?.country || "") || resolveCountryIso(user?.address?.country || "");

    /*
      The account's country wins over what we detected. Replace only a value detection
      itself put there, or a blank one. A country the donor picked stays.
    */
    if (fromUser) {
      const changedByDonor = existing && existing !== detectedIsoRef.current;
      if (!changedByDonor && existing !== fromUser) {
        const c = Country.getCountryByCode(fromUser);
        setCountryCode(fromUser);
        if (c) update({ country: c.name, donorCountryCode: c.isoCode });
        return;
      }
    }

    if (existing) {
      setCountryCode((prev) => (prev === existing ? prev : existing));
      // A pre-filled country usually arrives as a NAME with no ISO (e.g. from the profile),
      // and payment/tax country + step validation both need the code. Keep the draft in step.
      if (String(data.donorCountryCode || "").toUpperCase() !== existing) {
        update({ donorCountryCode: existing });
      }
      return;
    }

    if (fromUser) {
      const c = Country.getCountryByCode(fromUser);
      setCountryCode(fromUser);
      if (c) update({ country: c.name, donorCountryCode: c.isoCode });
      return;
    }

    if (prefillAttempted.current) return;
    prefillAttempted.current = true;

    /*
      Nothing from the draft or the donor's profile, so ask the server for the visitor's
      country. It reads the proxy header (cf-ipcountry) and costs no third-party call. The
      answer only fills a blank form, and only if the donor has not picked a country in the
      meantime. The phone dial code reads the same draft field, so it follows along.
    */
    let alive = true;
    getDetectedCountry().then((iso) => {
      if (!alive) return;
      if (!iso) {
        // Nothing detected (no proxy header, e.g. on localhost). Allow a later attempt.
        prefillAttempted.current = false;
        return;
      }
      const current = dataRef.current || {};
      const alreadyPicked =
        resolveCountryIso(current.donorCountryCode) || resolveCountryIso(current.country);
      if (alreadyPicked) return;

      const c = Country.getCountryByCode(iso);
      if (!c) return;
      detectedIsoRef.current = iso;
      setCountryCode(iso);
      update({ country: c.name, donorCountryCode: c.isoCode });
    });

    return () => {
      /*
        This effect re-runs when the signed-in user arrives. If that happens mid-lookup, cancel
        this answer but allow the next run to ask again, otherwise the country is never filled.
      */
      if (!detectedIsoRef.current) prefillAttempted.current = false;
      alive = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.donorCountryCode, data.country, user]);

  // Load the province/city list for the picked country, then restore a stored province.
  useEffect(() => {
    if (!countryCode) {
      setGeo({ states: [], allCities: [] });
      return undefined;
    }
    let alive = true;
    setGeoLoading(true);

    loadCountryGeo(countryCode)
      .then((next) => {
        if (!alive) return;
        setGeo(next);
        /*
          A province the list knows is selected by its code. One it does not know (saved earlier,
          or typed through address search) keeps its own name as the value, so the picker shows
          the donor's real choice instead of a blank placeholder.
        */
        const storedProvince = String(dataRef.current?.province ?? "").trim();
        setStateCode(stateCodeFromName(next, storedProvince) || storedProvince);
      })
      .catch(() => {
        if (!alive) return;
        setGeo({ states: [], allCities: [] });
      })
      .finally(() => {
        if (alive) setGeoLoading(false);
      });

    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryCode]);

  const countryOptions = useMemo(
    () => Country.getAllCountries().map((c) => ({ value: c.isoCode, label: c.name })),
    []
  );

  /*
    A province saved before this picker existed (or typed through address search) may not be in
    the list. It is kept as an option, so the dropdown shows the donor's real value instead of
    looking empty and silently changing their address.
  */
  const stateOptions = useMemo(() => {
    const options = stateOptionsFrom(geo);
    const stored = String(data.province ?? "").trim();
    if (!stored || stateCodeFromName(geo, stored)) return options;
    return [{ value: stored, label: stored }, ...options];
  }, [geo, data.province]);

  const cityOptions = useMemo(() => {
    if (!stateCode) return [];
    const options = cityOptionsFrom(geo, stateCode);
    const stored = String(data.city ?? "").trim();
    if (!stored || options.some((o) => o.value === stored)) return options;
    return [{ value: stored, label: stored }, ...options];
  }, [geo, stateCode, data.city]);

  /*
    Whether the country has a real province list. A province saved earlier is added to the
    options so the picker can show it, but it must not make an empty country look pickable.
  */
  const hasStates = geo.states.length > 0;

  const addressField = (key) => ({
    value:    data[key] ?? "",
    onChange: (e) => { update({ [key]: e.target.value }); setError(""); },
  });

  const handleCountryChange = (isoCode) => {
    const country = Country.getCountryByCode(isoCode);
    setCountryCode(isoCode);
    setStateCode("");
    update({
      country: country?.name ?? "",
      donorCountryCode: country?.isoCode ?? isoCode,
      province: "",
      city: "",
      // An old country's postal code should not stay behind.
      zip: "",
    });
    setZipTouched(false);
    setError("");
  };

  const handleStateChange = (code) => {
    setStateCode(code);
    // An unknown province carries its own name as the value, so it is stored as-is.
    update({ province: stateNameFromCode(geo, code) || code, city: "" });
    setError("");
  };

  const handleCityChange = (cityName) => {
    update({ city: cityName });
    setError("");
  };

  // called when Google Places autocomplete selects an address.
  // Country name + ISO code both come from here so the single Country field,
  // the address, and the payment/tax country never drift apart.
  const handlePlaceSelect = useCallback((parsed) => {
    setStateCode(parsed.stateCode);
    update({
      addressLine1: parsed.addressLine1,
      country:      parsed.country,
      ...(parsed.countryCode ? { donorCountryCode: parsed.countryCode } : {}),
      province:     parsed.province,
      city:         parsed.city,
      zip:          parsed.zip,
    });
    setError("");
  }, [update, setError]);

  return (
    /*
      No `overflow-hidden` here: the country/state/city dropdowns open as absolutely positioned
      panels and were being clipped to the box, so a long list was cut off inside it. The header
      rounds itself instead, which keeps the corners clean without trapping the panels.
    */
    <div className="border border-solid border-[#E5E7EB] rounded-2xl">
      <button
        type="button"
        onClick={() => setAddressExpanded((v) => !v)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 bg-[#F9F9F9] hover:bg-[#F3F4F6] transition-colors cursor-pointer ${
          addressExpanded ? "rounded-t-2xl" : "rounded-2xl"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <p className="shrink-0 text-[15px] sm:text-[17px] font-bold leading-snug text-[#1A1A1A]">Address Information</p>
          {/* Collapsed: the saved place, kept to one truncated line. A pill wide enough for
              "Timmimoun, Algeria" pushed the heading onto two lines and filled the bar. */}
          {!addressExpanded && data.addressLine1?.trim() && (
            <span className="min-w-0 truncate text-[12px] text-[#737373]">
              {data.city ? `${data.city}, ${data.country}` : data.country}
            </span>
          )}
        </div>
        <ChevronIcon open={addressExpanded} />
      </button>

      {addressExpanded && (
        <div className="flex flex-col gap-4 px-4 py-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[13px] font-medium text-[#111827]">
                Address Line 1<span className="text-[#EA3335] ml-0.5">*</span>
              </label>
              {/* The toggle only makes sense when there is a search to switch away from. */}
              {!noKey && (
                <button
                  type="button"
                  onClick={() => setAddressManual((v) => !v)}
                  className="shrink-0 text-[11px] font-medium text-[#EA3335] hover:underline cursor-pointer"
                >
                  {addressManual ? "Use address search" : "Enter address manually"}
                </button>
              )}
            </div>

            {/*
              Two modes, decided by whether a Google Maps key is configured:
              with a key, a search box that fills the rest of the address;
              without one, a plain field and the full set of manual dropdowns below.
            */}
            {noKey ? (
              <Field
                label=""
                required
                placeholder="Street address"
                {...addressField("addressLine1")}
              />
            ) : (
              <GooglePlacesInput
                value={data.addressLine1 ?? ""}
                onChange={(e) => { update({ addressLine1: e.target.value }); setError(""); }}
                onPlaceSelect={handlePlaceSelect}
                placeholder="Start typing your address…"
                apiKey={googleMapsApiKey || ""}
              />
            )}

            {!noKey && (
              <p className="text-[11px] text-[#AEAEAE]">
                Select from suggestions to auto-fill country, state and city — or type manually.
              </p>
            )}
          </div>

          {/* Search mode hides these: picking a suggestion fills them behind the scenes. */}
          {isManual && (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-[13px] font-medium text-[#111827]">
                  Country<span className="text-[#EA3335] ml-0.5">*</span>
                </label>
                <CustomDropdown
                  variant="form"
                  options={countryOptions}
                  value={countryCode}
                  onChange={handleCountryChange}
                  placeholder="Select country"
                  label="Countries"
                  maxHeight="220px"
                />
                <p className="text-[11px] text-[#AEAEAE]">
                  Used for payment processing and tax receipt eligibility.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-[#111827]">
                    Province or State<span className="text-[#EA3335] ml-0.5">*</span>
                  </label>
                  {countryCode && !geoLoading && !hasStates ? (
                    /* No province data for this country, so it is typed. A dropdown here would
                       open an empty list and trap the donor. */
                    <Field
                      label=""
                      required
                      placeholder="Enter province or state"
                      {...addressField("province")}
                    />
                  ) : (
                    <CustomDropdown
                      variant="form"
                      options={stateOptions}
                      value={stateCode}
                      onChange={handleStateChange}
                      placeholder={
                        !countryCode ? "Select country first" : geoLoading ? "Loading…" : "Select state"
                      }
                      label="States"
                      maxHeight="220px"
                      disabled={!countryCode || geoLoading}
                    />
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-[#111827]">
                    City<span className="text-[#EA3335] ml-0.5">*</span>
                  </label>
                  {countryCode && !geoLoading && !hasStates ? (
                    <Field
                      label=""
                      required
                      placeholder="Enter city"
                      {...addressField("city")}
                    />
                  ) : (
                    <CustomDropdown
                      variant="form"
                      options={cityOptions}
                      value={data.city ?? ""}
                      onChange={handleCityChange}
                      placeholder={
                        !stateCode ? "Select state first" : geoLoading ? "Loading…" : "Select city"
                      }
                      label="Cities"
                      maxHeight="220px"
                      disabled={!stateCode || geoLoading}
                    />
                  )}
                </div>
              </div>

              <Field
                label="Zip or Postal Code"
                required={countryUsesPostalCode(countryCode) || !countryCode}
                placeholder="e.g. 10001"
                error={
                  zipTouched &&
                  countryUsesPostalCode(countryCode) &&
                  String(data.zip ?? "").trim() &&
                  !isValidPostalCode(data.zip, countryCode)
                    ? "Enter a valid postal code for this country."
                    : ""
                }
                onBlur={() => setZipTouched(true)}
                {...addressField("zip")}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AddressSection;
