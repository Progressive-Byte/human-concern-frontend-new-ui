import { useEffect, useMemo, useState } from "react";
import { Country } from "country-state-city";
import { Loader2, Save } from "lucide-react";
import CustomDropdown from "@/components/common/CustomDropdown";
import PhoneField from "@/components/ui/PhoneField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCountryIso } from "@/utils/isoHelpers";
import { loadCountryGeo, stateOptionsFrom, cityOptionsFrom, stateNameFromCode, stateCodeFromName } from "@/utils/geoData";

function ProfileField({ label, value, onChange, placeholder = "", type = "text", readOnly }) {
  return (
    <div className="space-y-1.5">
      {label ? <Label>{label}</Label> : null}
      <Input
        type={type}
        value={value}
        onChange={readOnly ? undefined : onChange}
        readOnly={readOnly}
        placeholder={placeholder}
      />
    </div>
  );
}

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
    <Card>
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <ProfileField label="Organization" value={form.organization} onChange={setField("organization")} placeholder="Organization" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ProfileField label="First Name" value={form.firstName} onChange={setField("firstName")} placeholder="First name" />
              <ProfileField label="Last Name"  value={form.lastName}  onChange={setField("lastName")}  placeholder="Last name" />
            </div>

            <ProfileField label="Email Address" value={form.email} type="email" readOnly />
            <PhoneField label="Phone Number" value={form.phone} onChange={setField("phone")} />

            <div className="pt-2">
              <p className="text-sm font-semibold text-foreground">Address</p>
              <p className="mt-1 text-xs text-muted-foreground">Used for receipts and billing where applicable</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ProfileField label="Address Line 1" value={form.address?.line1 || ""}      onChange={setAddress("line1")}      placeholder="12 Main St" />
              <ProfileField label="Street Name"    value={form.address?.streetName || ""} onChange={setAddress("streetName")} placeholder="Main St" />

              <div className="space-y-1.5">
                <Label>Country</Label>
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

              <div className="space-y-1.5">
                <Label>State</Label>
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
                  <ProfileField
                    value={form.address?.state || ""}
                    onChange={setAddress("state")}
                    placeholder={countryCode ? "No states listed — type manually" : "Select country first"}
                    readOnly={!countryCode}
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label>City</Label>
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
                  <ProfileField
                    value={form.address?.city || ""}
                    onChange={setAddress("city")}
                    placeholder={stateCode ? "No cities listed — type manually" : "Select state first"}
                    readOnly={!stateCode}
                  />
                )}
              </div>

              <ProfileField label="Postal Code" value={form.address?.postalCode || ""} onChange={setAddress("postalCode")} placeholder="00000" />
            </div>

            <div className="pt-1">
              <Button
                type="button"
                disabled={savingProfile}
                onClick={onSave}
                className="bg-[#EA3335] text-white hover:bg-[#C52B2D]"
              >
                {savingProfile ? <Loader2 className="animate-spin" /> : <Save />}
                {savingProfile ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
