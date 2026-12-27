"use client";

import { useState } from "react";
import { Building2, Globe, KeyRound, Lightbulb, ListChecks, MessageSquare, Save } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import CustomNotesEditor from "@/app/admin/forms/components/goalsDates/CustomNotesEditor";
import GlobalCauseDropdownEditor, { GLOBAL_CAUSE_DROPDOWN_KEY } from "../GlobalCauseDropdownEditor";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GENERAL_GROUPS, isGroupDirty } from "../../generalSettingsUtils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GroupLabel({ groupKey }) {
  const group = GENERAL_GROUPS[groupKey];
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {group.label}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{group.description}</p>
    </div>
  );
}

function GroupSaveBar({ dirty, busy, savingThis, label, onClick }) {
  return (
    <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-xs font-medium">
        <span className={`size-2 rounded-full ${dirty ? "bg-amber-500" : "bg-emerald-500"}`} />
        <span className={dirty ? "text-amber-700" : "text-muted-foreground"}>
          {dirty ? "Unsaved changes" : "All changes saved"}
        </span>
      </div>
      <Button type="button" onClick={onClick} disabled={!dirty || busy} className="gap-2">
        <Save />
        {savingThis ? "Saving…" : label}
      </Button>
    </div>
  );
}

const GeneralTab = ({ value, initial, onChange, loading, saving, savingGroup, onSaveGroup }) => {
  const organization = value?.organization || {};
  const localization = value?.localization || {};
  const integrations = value?.integrations || {};
  const regularGlobalNotes = (Array.isArray(organization.globalNote) ? organization.globalNote : []).filter(
    (note) => note?.key !== GLOBAL_CAUSE_DROPDOWN_KEY
  );
  const [errors, setErrors] = useState({});

  const dirty = {
    organization: isGroupDirty(value, initial, "organization"),
    formFields: isGroupDirty(value, initial, "formFields"),
    platform: isGroupDirty(value, initial, "platform"),
  };

  function clearError(key) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  }

  function validateGroup(groupKey) {
    const found = {};

    if (groupKey === "organization") {
      const name = String(organization.organizationName ?? "").trim();
      const initialName = String(initial?.organization?.organizationName ?? "").trim();
      if (name !== initialName && !name) {
        found.organizationName = "Organization name is required.";
      }

      const email = String(organization.contactEmail ?? "").trim();
      const initialEmail = String(initial?.organization?.contactEmail ?? "").trim();
      if (email && !EMAIL_RE.test(email)) {
        found.contactEmail = "Enter a valid email address.";
      } else if (!email && initialEmail) {
        found.contactEmail = "Contact email is required.";
      }

      const min = Number(organization.tipMinPercent ?? 0);
      const max = Number(organization.tipMaxPercent ?? 15);
      const def = Number(organization.tipDefaultPercent ?? 0);
      if (min > max) found.tipMinPercent = "Min tip cannot be greater than Max tip.";
      if (def < min) found.tipDefaultPercent = "Default tip cannot be below Min tip.";
      else if (def > max) found.tipDefaultPercent = "Default tip cannot be above Max tip.";

      const tipLabel = String(organization.tipLabel ?? "").trim();
      const initialTipLabel = String(initial?.organization?.tipLabel ?? "").trim();
      if (tipLabel !== initialTipLabel && !tipLabel) {
        found.tipLabel = "Tip label is required.";
      }
    }

    if (groupKey === "formFields") {
      const cause = organization.causeDropdown;
      if (cause && typeof cause === "object") {
        if (!String(cause.label || "").trim()) {
          found.causeQuestion = "Question is required.";
        }
        const options = Array.isArray(cause.options) ? cause.options : [];
        const validCount = options.filter(
          (opt) => String(opt?.label || "").trim() && String(opt?.value || "").trim()
        ).length;
        if (validCount < 2) {
          found.causeOptions = "Add at least two options with a label and value.";
        }
      }
    }

    if (groupKey === "platform") {
      if (!String(localization.defaultLanguage ?? "").trim()) {
        found.defaultLanguage = "Select a default language.";
      }
    }

    return found;
  }

  function handleSaveGroup(groupKey) {
    const found = validateGroup(groupKey);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSaveGroup?.(groupKey);
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <GroupLabel groupKey="organization" />

        <SettingsSectionCard
          icon={<Building2 className="size-5" />}
          title="Organization Details"
          subtitle="Basic information about your organization"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field data-invalid={Boolean(errors.organizationName)}>
              <FieldLabel htmlFor="org-name">Organization Name *</FieldLabel>
              <Input
                id="org-name"
                value={organization.organizationName || ""}
                onChange={(e) => {
                  clearError("organizationName");
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), organizationName: e.target.value } }));
                }}
                placeholder="Organization name"
                disabled={loading}
                aria-invalid={Boolean(errors.organizationName)}
              />
              <FieldError>{errors.organizationName}</FieldError>
            </Field>
            <Field>
              <FieldLabel htmlFor="org-tax-id">Tax ID / EIN</FieldLabel>
              <Input
                id="org-tax-id"
                value={organization.taxId || ""}
                onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), taxId: e.target.value } }))}
                placeholder="XX-XXXXXXX"
                disabled={loading}
              />
            </Field>
            <div className="md:col-span-2">
              <Field>
                <FieldLabel htmlFor="org-address">Address</FieldLabel>
                <Input
                  id="org-address"
                  value={organization.address || ""}
                  onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), address: e.target.value } }))}
                  placeholder="123 Charity Lane, City, State, ZIP"
                  disabled={loading}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="org-phone">Phone</FieldLabel>
              <Input
                id="org-phone"
                type="tel"
                value={organization.phone || ""}
                onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), phone: e.target.value } }))}
                placeholder="+1 (555) 123-4567"
                disabled={loading}
              />
            </Field>
            <Field data-invalid={Boolean(errors.contactEmail)}>
              <FieldLabel htmlFor="org-contact-email">Contact Email</FieldLabel>
              <Input
                id="org-contact-email"
                type="email"
                value={organization.contactEmail || ""}
                onChange={(e) => {
                  clearError("contactEmail");
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), contactEmail: e.target.value } }));
                }}
                placeholder="contact@example.org"
                disabled={loading}
                aria-invalid={Boolean(errors.contactEmail)}
              />
              <FieldError>{errors.contactEmail}</FieldError>
            </Field>
            <div className="md:col-span-2">
              <Field>
                <FieldLabel htmlFor="org-tax-statement">Tax Acknowledgment Statement</FieldLabel>
                <Textarea
                  id="org-tax-statement"
                  value={organization.taxAcknowledgmentStatement || ""}
                  onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), taxAcknowledgmentStatement: e.target.value } }))}
                  placeholder="No goods or services were provided in exchange for this donation."
                  disabled={loading}
                />
                <p className="mt-1 text-xs text-muted-foreground">Shown on donor receipts after a donation.</p>
              </Field>
            </div>
          </div>
        </SettingsSectionCard>

        <SettingsSectionCard
          icon={<Lightbulb className="size-5" />}
          title="Tipping"
          subtitle="The tip slider's range, its starting percent, and the text donors see"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field data-invalid={Boolean(errors.tipMinPercent)}>
              <FieldLabel htmlFor="tip-min">Min Tip % *</FieldLabel>
              <Input
                id="tip-min"
                type="number"
                min={0}
                max={15}
                step={1}
                value={organization.tipMinPercent ?? 0}
                onChange={(e) => {
                  clearError("tipMinPercent");
                  const raw = e.target.value;
                  const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipMinPercent: next } }));
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.tipMinPercent)}
              />
              <p className="text-xs text-muted-foreground">The donor cannot go below this.</p>
              <FieldError>{errors.tipMinPercent}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="tip-max">Max Tip % *</FieldLabel>
              <Input
                id="tip-max"
                type="number"
                min={0}
                max={15}
                step={1}
                value={organization.tipMaxPercent ?? 15}
                onChange={(e) => {
                  clearError("tipMinPercent");
                  const raw = e.target.value;
                  const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipMaxPercent: next } }));
                }}
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">The donor cannot go above this.</p>
            </Field>

            <Field data-invalid={Boolean(errors.tipDefaultPercent)}>
              <FieldLabel htmlFor="tip-default">Default Tip % *</FieldLabel>
              <Input
                id="tip-default"
                type="number"
                min={0}
                max={15}
                step={1}
                value={organization.tipDefaultPercent ?? ""}
                onChange={(e) => {
                  clearError("tipDefaultPercent");
                  const raw = e.target.value;
                  const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipDefaultPercent: next } }));
                }}
                disabled={loading}
                aria-invalid={Boolean(errors.tipDefaultPercent)}
              />
              <p className="text-xs text-muted-foreground">Where the slider starts. Must sit between Min and Max.</p>
              <FieldError>{errors.tipDefaultPercent}</FieldError>
            </Field>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4">
            <Field data-invalid={Boolean(errors.tipLabel)}>
              <FieldLabel htmlFor="tip-label">Tip Label *</FieldLabel>
              <Input
                id="tip-label"
                value={organization.tipLabel || ""}
                onChange={(e) => {
                  clearError("tipLabel");
                  onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipLabel: e.target.value } }));
                }}
                placeholder="Platform Support Fees"
                disabled={loading}
                aria-invalid={Boolean(errors.tipLabel)}
              />
              <FieldError>{errors.tipLabel}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="tip-description">Tip Description</FieldLabel>
              <Input
                id="tip-description"
                value={organization.tipDescription || ""}
                onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipDescription: e.target.value } }))}
                placeholder="Voluntary support for platform maintenance"
                disabled={loading}
              />
            </Field>
          </div>
        </SettingsSectionCard>

        <GroupSaveBar
          dirty={dirty.organization}
          busy={saving || loading}
          savingThis={savingGroup === "organization"}
          label={GENERAL_GROUPS.organization.saveLabel}
          onClick={() => handleSaveGroup("organization")}
        />
      </section>

      <section className="space-y-4">
        <GroupLabel groupKey="formFields" />

        <SettingsSectionCard
          icon={<ListChecks className="size-5" />}
          title="Global Cause Dropdown"
          subtitle="One dropdown shown below the cause section on every complex donation form"
        >
          <GlobalCauseDropdownEditor
            value={organization.causeDropdown || null}
            errors={errors}
            onChange={(newValue) => {
              if (errors.causeQuestion || errors.causeOptions) {
                setErrors((prev) => ({ ...prev, causeQuestion: "", causeOptions: "" }));
              }
              onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), causeDropdown: newValue } }));
            }}
            disabled={loading}
          />
        </SettingsSectionCard>

        <SettingsSectionCard
          icon={<MessageSquare className="size-5" />}
          title="Global Custom Fields"
          subtitle="Custom fields that can be enabled on any form"
        >
          <CustomNotesEditor
            value={regularGlobalNotes}
            onChange={(newValue) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), globalNote: newValue } }))}
            disabled={loading}
            hideHeading
            hideDescription
            addButtonClassName="border-red-600/30 bg-red-600/5 text-red-700 hover:bg-red-600/10"
          />
        </SettingsSectionCard>

        <GroupSaveBar
          dirty={dirty.formFields}
          busy={saving || loading}
          savingThis={savingGroup === "formFields"}
          label={GENERAL_GROUPS.formFields.saveLabel}
          onClick={() => handleSaveGroup("formFields")}
        />
      </section>

      <section className="space-y-4">
        <GroupLabel groupKey="platform" />

        <SettingsSectionCard icon={<Globe className="size-5" />} title="Localization" subtitle="Language preference">
          <div className="grid grid-cols-1 gap-4">
            <Field data-invalid={Boolean(errors.defaultLanguage)}>
              <FieldLabel htmlFor="default-language">Default Language *</FieldLabel>
              <AdminSelect
                id="default-language"
                value={localization.defaultLanguage || ""}
                onChange={(next) => {
                  clearError("defaultLanguage");
                  onChange?.((prev) => ({ ...prev, localization: { ...(prev?.localization || {}), defaultLanguage: next } }));
                }}
                disabled={loading}
                placeholder="Select a language"
                options={[
                  { value: "en", label: "English" },
                  { value: "es", label: "Spanish" },
                  { value: "ar", label: "Arabic" },
                  { value: "fr", label: "French" },
                ]}
                className="w-full"
              />
              <FieldError>{errors.defaultLanguage}</FieldError>
            </Field>
          </div>
        </SettingsSectionCard>

        <SettingsSectionCard
          icon={<KeyRound className="size-5" />}
          title="Integrations"
          subtitle="Third-party keys used by the public site"
        >
          <div className="grid grid-cols-1 gap-4">
            <Field>
              <FieldLabel htmlFor="google-maps-key">Google Maps API Key (optional)</FieldLabel>
              <Input
                id="google-maps-key"
                value={integrations.googleMapsApiKey || ""}
                onChange={(e) => onChange?.((prev) => ({ ...prev, integrations: { ...(prev?.integrations || {}), googleMapsApiKey: e.target.value } }))}
                placeholder="AIza…"
                disabled={loading}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                Powers the address autocomplete on the donation form. Enable “Places API” for this key and restrict it by HTTP referrer in Google Cloud. Without a key, donors type their address manually.
              </p>
            </Field>
          </div>
        </SettingsSectionCard>

        <GroupSaveBar
          dirty={dirty.platform}
          busy={saving || loading}
          savingThis={savingGroup === "platform"}
          label={GENERAL_GROUPS.platform.saveLabel}
          onClick={() => handleSaveGroup("platform")}
        />
      </section>
    </div>
  );
};

export default GeneralTab;
