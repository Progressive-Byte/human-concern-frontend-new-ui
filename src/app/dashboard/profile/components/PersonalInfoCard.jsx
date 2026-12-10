import { useEffect, useMemo, useState } from "react";
import { Country } from "country-state-city";
import { UserIcon, SaveIcon } from "@/components/common/SvgIcon";
import UserSectionHeader from "@/components/ui/UserSectionHeader";
import Field from "@/components/ui/Field";
import PhoneField from "@/components/ui/PhoneField";
import CustomDropdown from "@/components/common/CustomDropdown";
import { SkeletonStack } from "@/components/ui/Skeleton";
import { resolveCountryIso } from "@/utils/isoHelpers";
import { loadCountryGeo, stateOptionsFrom, cityOptionsFrom, stateNameFromCode, stateCodeFromName } from "@/utils/geoData";

const LABEL_CLASS = "text-[13px] font-medium text-[#111827] mb-1.5 block";

export function PersonalInfoCard({ loading, savingProfile, form, setField, setAddress, setAddressValue, onSave }) {
  const savedCountry = form.address?.country || "";
  const savedState   = form.address?.state || "";

  // Country/State/City use the same pickers and the same data as the donation form, so a saved
  // value resolves back to the right selection.
  const countryCode = useMemo(() => resolveCountryIso(savedCountry) || "", [savedCountry]);

  // Province and city lists for the picked country. Same per-country files as the donate step.
  const [geo, setGeo] = useState({ states: [], allCities: [] });
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    if (!countryCode) {
      setGeo({ states: [], allCities: [] });
      return undefined;
    }
    let alive = true;
    setGeoLoading(true);
    loadCountryGeo(countryCode)
      .then((next) => { if (alive) setGeo(next); })
      .catch(() => { if (alive) setGeo({ states: [], allCities: [] }); })
      .finally(() => { if (alive) setGeoLoading(false); });
    return () => { alive = false; };
  }, [countryCode]);

  const stateCode = useMemo(
    () => stateCodeFromName(geo, savedState),
    [geo, savedState]
  );

  const countryOptions = useMemo(
    () => Country.getAllCountries().map((c) => ({ value: c.isoCode, label: c.name })),
    []
  );

  // A saved province the list does not know stays selectable, so saving does not drop it.
  const stateOptions = useMemo(() => {
    const options = stateOptionsFrom(geo);
    if (!savedState.trim() || stateCodeFromName(geo, savedState)) return options;
    return [{ value: savedState, label: savedState }, ...options];
  }, [geo, savedState]);

  const cityOptions = useMemo(() => {
    if (!stateCode) return [];
    const options = cityOptionsFrom(geo, stateCode);
    const savedCity = String(form.address?.city || "").trim();
    if (!savedCity || options.some((o) => o.value === savedCity)) return options;
    return [{ value: savedCity, label: savedCity }, ...options];
  }, [geo, stateCode, form.address?.city]);

  const handleCountryChange = (isoCode) => {
    const country = Country.getCountryByCode(isoCode);
    setAddressValue("country", country?.name || "");
    setAddressValue("state", "");
    setAddressValue("city", "");
  };

  const handleStateChange = (code) => {
    setAddressValue("state", stateNameFromCode(geo, code));
    setAddressValue("city", "");
  };

  const handleCityChange = (cityName) => setAddressValue("city", cityName);

  const hasStates = stateOptions.length > 0;
  const stateIsPicklist = Boolean(countryCode) && hasStates && !geoLoading;
  const cityIsPicklist  = Boolean(stateCode) && cityOptions.length > 0 && !geoLoading;

  return (
    <section className="bg-white rounded-2xl border border-solid border-[#E5E7EB] p-5 md:p-6">
      <UserSectionHeader icon={UserIcon} title="Personal Information" variant="user" />

      <div className="mt-5 space-y-4">
        {loading ? (
          <SkeletonStack count={6} />
        ) : (
          <>
            <Field label="Organization" value={form.organization} onChange={setField("organization")} placeholder="Organization" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="First Name" value={form.firstName} onChange={setField("firstName")} placeholder="First name" />
              <Field label="Last Name"  value={form.lastName}  onChange={setField("lastName")}  placeholder="Last name" />
            </div>

            <Field label="Email Address" value={form.email} type="email" readOnly />
            <PhoneField label="Phone Number" value={form.phone} onChange={setField("phone")} />

            <div className="pt-2">
              <p className="text-[13px] font-semibold text-[#111827]">Address</p>
              <p className="mt-1 text-[12px] text-[#6B7280]">Used for receipts and billing where applicable</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Address Line 1" value={form.address?.line1 || ""}      onChange={setAddress("line1")}      placeholder="12 Main St" />
              <Field label="Street Name"    value={form.address?.streetName || ""} onChange={setAddress("streetName")} placeholder="Main St" />

              <div>
                <label className={LABEL_CLASS}>Country</label>
                <CustomDropdown
                  variant="form"
                  options={countryOptions}
                  value={countryCode}
                  onChange={handleCountryChange}
                  placeholder="Select country"
                  label="Countries"
                  maxHeight="220px"
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>State</label>
                {stateIsPicklist ? (
                  <CustomDropdown
                    variant="form"
                    options={stateOptions}
                    value={stateCode}
                    onChange={handleStateChange}
                    placeholder="Select state"
                    label="States"
                    maxHeight="220px"
                  />
                ) : (
                  <Field
                    label=""
                    value={form.address?.state || ""}
                    onChange={setAddress("state")}
                    placeholder={countryCode ? "No states listed — type manually" : "Select country first"}
                    readOnly={!countryCode}
                  />
                )}
              </div>

              <div>
                <label className={LABEL_CLASS}>City</label>
                {cityIsPicklist ? (
                  <CustomDropdown
                    variant="form"
                    options={cityOptions}
                    value={form.address?.city || ""}
                    onChange={handleCityChange}
                    placeholder="Select city"
                    label="Cities"
                    maxHeight="220px"
                  />
                ) : (
                  <Field
                    label=""
                    value={form.address?.city || ""}
                    onChange={setAddress("city")}
                    placeholder={stateCode ? "No cities listed — type manually" : "Select state first"}
                    readOnly={!stateCode}
                  />
                )}
              </div>

              <Field label="Postal Code" value={form.address?.postalCode || ""} onChange={setAddress("postalCode")} placeholder="00000" />
            </div>

            <div className="pt-1">
              <button
                type="button"
                disabled={savingProfile}
                onClick={onSave}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EA3335] px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {SaveIcon}
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
