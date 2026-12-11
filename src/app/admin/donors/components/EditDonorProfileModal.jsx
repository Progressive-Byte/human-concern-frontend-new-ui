"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminDonorByKey, getAdminDonors, updateAdminDonor } from "@/services/admin";
import { register } from "@/services/authService";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function normalizeStr(v) {
  const s = String(v ?? "").trim();
  return s;
}

function unwrapDonorObject(res) {
  const wrapped = res?.data && typeof res.data === "object" && !Array.isArray(res.data) ? res.data : res;
  return wrapped?.donor && typeof wrapped.donor === "object" ? wrapped.donor : wrapped;
}

function TextField({ id, label, value, onChange, type = "text", disabled = false }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
    </Field>
  );
}

function AddressFields({
  line1,
  setLine1,
  city,
  setCity,
  state,
  setState,
  postalCode,
  setPostalCode,
  streetName,
  setStreetName,
  country,
  setCountry,
  disabled,
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">Address</FieldLegend>
      <FieldGroup>
        <TextField id="donor-line1" label="Line 1" value={line1} onChange={setLine1} disabled={disabled} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <TextField id="donor-city" label="City" value={city} onChange={setCity} disabled={disabled} />
          <TextField id="donor-state" label="State" value={state} onChange={setState} disabled={disabled} />
          <TextField id="donor-postal" label="Postal Code" value={postalCode} onChange={setPostalCode} disabled={disabled} />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <TextField id="donor-street" label="Street Name" value={streetName} onChange={setStreetName} disabled={disabled} />
          <TextField id="donor-country" label="Country" value={country} onChange={setCountry} disabled={disabled} />
        </div>
      </FieldGroup>
    </FieldSet>
  );
}

const EditDonorProfileModal = ({ open, donorKey, donor, mode = "edit", onClose, onSaved }) => {
  const toast = useToast();
  const isCreate = mode === "create";
  const donorLabel = useMemo(() => String(donor?.name || donor?.email || donorKey || "Donor"), [donor, donorKey]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");

  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [streetName, setStreetName] = useState("");
  const [country, setCountry] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(false);
    setError("");

    setEmail(normalizeStr(donor?.email));
    setPassword("");
    setName(normalizeStr(donor?.name));
    setFirstName(normalizeStr(donor?.firstName));
    setLastName(normalizeStr(donor?.lastName));
    setPhone(normalizeStr(donor?.phone));
    setOrganization(normalizeStr(donor?.organization));

    setLine1(normalizeStr(donor?.address?.line1));
    setCity(normalizeStr(donor?.address?.city));
    setState(normalizeStr(donor?.address?.state));
    setPostalCode(normalizeStr(donor?.address?.postalCode));
    setStreetName(normalizeStr(donor?.address?.streetName));
    setCountry(normalizeStr(donor?.address?.country));
  }, [open, donor]);

  useEffect(() => {
    if (!open || isCreate) return;
    const key = normalizeStr(donorKey);
    if (!key) return;
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        const fresh = await getAdminDonorByKey(key);
        if (!alive) return;
        const donorObj = unwrapDonorObject(fresh) || {};
        setEmail(normalizeStr(donorObj?.email));
        setName(normalizeStr(donorObj?.name));
        setFirstName(normalizeStr(donorObj?.firstName));
        setLastName(normalizeStr(donorObj?.lastName));
        setPhone(normalizeStr(donorObj?.phone));
        setOrganization(normalizeStr(donorObj?.organization));
        setLine1(normalizeStr(donorObj?.address?.line1));
        setCity(normalizeStr(donorObj?.address?.city));
        setState(normalizeStr(donorObj?.address?.state));
        setPostalCode(normalizeStr(donorObj?.address?.postalCode));
        setStreetName(normalizeStr(donorObj?.address?.streetName));
        setCountry(normalizeStr(donorObj?.address?.country));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load donor profile.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [open, donorKey, isCreate]);

  async function handleSave(e) {
    e.preventDefault();
    setError("");

    if (isCreate) {
      const org = normalizeStr(organization);
      const fn = normalizeStr(firstName);
      const ln = normalizeStr(lastName);
      const em = normalizeStr(email);
      const pw = String(password || "");

      if (!fn || !ln || !em || !pw) {
        setError("First name, last name, email, and password are required.");
        return;
      }
      if (pw.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      setLoading(true);
      try {
        const fallbackOrganization = org || `${fn} ${ln}`.trim() || em;
        const res = await register({
          organization: fallbackOrganization,
          firstName: fn,
          lastName: ln,
          email: em,
          password: pw,
        });

        const optionalPayload = {};
        const n = normalizeStr(name);
        const ph = normalizeStr(phone);
        if (n) optionalPayload.name = n;
        if (ph) optionalPayload.phone = ph;
        if (org) optionalPayload.organization = org;

        const addr = {};
        if (normalizeStr(line1)) addr.line1 = normalizeStr(line1);
        if (normalizeStr(city)) addr.city = normalizeStr(city);
        if (normalizeStr(postalCode)) addr.postalCode = normalizeStr(postalCode);
        if (normalizeStr(state)) addr.state = normalizeStr(state);
        if (normalizeStr(streetName)) addr.streetName = normalizeStr(streetName);
        if (normalizeStr(country)) addr.country = normalizeStr(country);
        if (Object.keys(addr).length > 0) optionalPayload.address = addr;

        if (Object.keys(optionalPayload).length > 0) {
          try {
            const donorListRes = await getAdminDonors({ page: "1", limit: "10", q: em });
            const donorItems = Array.isArray(donorListRes?.data)
              ? donorListRes.data
              : Array.isArray(donorListRes?.data?.data)
                ? donorListRes.data.data
                : Array.isArray(donorListRes?.data?.items)
                  ? donorListRes.data.items
                  : [];
            const createdDonor = donorItems.find((item) => String(item?.email || "").trim().toLowerCase() === em.toLowerCase());
            const createdKey = normalizeStr(createdDonor?.key || createdDonor?.donorKey || createdDonor?.id || createdDonor?._id);
            if (createdKey) {
              await updateAdminDonor(createdKey, optionalPayload);
            }
          } catch {
            // Registration already succeeded; optional profile enrichment can fail silently.
          }
        }

        toast.success(res?.data?.message || "Donor created");
        onSaved?.(null);
        onClose?.();
      } catch (e2) {
        const msg = e2?.message || "Create failed";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
      return;
    }

    const key = normalizeStr(donorKey);
    if (!key) {
      setError("Missing donor key.");
      return;
    }

    const payload = {};

    const n = normalizeStr(name);
    const fn = normalizeStr(firstName);
    const ln = normalizeStr(lastName);
    const ph = normalizeStr(phone);
    const org = normalizeStr(organization);

    if (n) payload.name = n;
    if (ph) payload.phone = ph;
    if (org) payload.organization = org;
    if (fn) payload.firstName = fn;
    if (ln) payload.lastName = ln;

    const addr = {};
    if (normalizeStr(line1)) addr.line1 = normalizeStr(line1);
    if (normalizeStr(city)) addr.city = normalizeStr(city);
    if (normalizeStr(postalCode)) addr.postalCode = normalizeStr(postalCode);
    if (normalizeStr(state)) addr.state = normalizeStr(state);
    if (normalizeStr(streetName)) addr.streetName = normalizeStr(streetName);
    if (normalizeStr(country)) addr.country = normalizeStr(country);
    if (Object.keys(addr).length > 0) payload.address = addr;

    if (Object.keys(payload).length === 0) {
      setError("No changes to save.");
      return;
    }

    setLoading(true);
    try {
      await updateAdminDonor(key, payload);
      const fresh = await getAdminDonorByKey(key);
      const freshObj = unwrapDonorObject(fresh);
      toast.success("Profile updated");
      onSaved?.(freshObj);
      onClose?.();
    } catch (e2) {
      const msg = e2?.message || "Update failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>{isCreate ? "Add Donor" : "Edit Profile"}</DialogTitle>
          <DialogDescription>{isCreate ? "Create a new donor account" : donorLabel}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSave} className="space-y-4">
          {isCreate ? (
            <>
              <FieldGroup>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <TextField id="donor-name" label="Full Name" value={name} onChange={setName} disabled={loading} />
                  <TextField
                    id="donor-organization"
                    label="Organization"
                    value={organization}
                    onChange={setOrganization}
                    disabled={loading}
                  />
                  <TextField id="donor-phone" label="Phone" value={phone} onChange={setPhone} disabled={loading} />
                  <TextField id="donor-email" label="Email" type="email" value={email} onChange={setEmail} disabled={loading} />
                  <TextField id="donor-first-name" label="First Name" value={firstName} onChange={setFirstName} disabled={loading} />
                  <TextField id="donor-last-name" label="Last Name" value={lastName} onChange={setLastName} disabled={loading} />
                </div>
                <TextField
                  id="donor-password"
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  disabled={loading}
                />
              </FieldGroup>

              <AddressFields
                line1={line1}
                setLine1={setLine1}
                city={city}
                setCity={setCity}
                state={state}
                setState={setState}
                postalCode={postalCode}
                setPostalCode={setPostalCode}
                streetName={streetName}
                setStreetName={setStreetName}
                country={country}
                setCountry={setCountry}
                disabled={loading}
              />
            </>
          ) : (
            <>
              <FieldGroup>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <TextField id="donor-name" label="Full Name" value={name} onChange={setName} disabled={loading} />
                  <TextField id="donor-phone" label="Phone" value={phone} onChange={setPhone} disabled={loading} />
                  <TextField id="donor-first-name" label="First Name" value={firstName} onChange={setFirstName} disabled={loading} />
                  <TextField id="donor-last-name" label="Last Name" value={lastName} onChange={setLastName} disabled={loading} />
                </div>
                <TextField
                  id="donor-organization"
                  label="Organization"
                  value={organization}
                  onChange={setOrganization}
                  disabled={loading}
                />
              </FieldGroup>

              <AddressFields
                line1={line1}
                setLine1={setLine1}
                city={city}
                setCity={setCity}
                state={state}
                setState={setState}
                postalCode={postalCode}
                setPostalCode={setPostalCode}
                streetName={streetName}
                setStreetName={setStreetName}
                country={country}
                setCountry={setCountry}
                disabled={loading}
              />
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (isCreate ? "Creating..." : "Saving...") : isCreate ? "Create Donor" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
export default EditDonorProfileModal;
