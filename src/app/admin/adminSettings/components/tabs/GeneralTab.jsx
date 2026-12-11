"use client";

import { Building2, FileText, Globe, KeyRound, Lightbulb, Save } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import CustomNotesEditor from "@/app/admin/forms/components/goalsDates/CustomNotesEditor";
import GlobalCauseDropdownEditor from "../GlobalCauseDropdownEditor";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const GeneralTab = ({ value, onChange, loading, saving, onSaveOrganization, onSaveLocalization, onSaveIntegrations }) => {
  const organization = value?.organization || {};
  const localization = value?.localization || {};
  const integrations = value?.integrations || {};
  const regularGlobalNotes = (Array.isArray(organization.globalNote) ? organization.globalNote : []).filter(
    (note) => note?.key !== "global_cause_dropdown"
  );

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={<Building2 className="size-5" />}
        title="Organization Details"
        subtitle="Basic information about your organization"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="org-name">Organization Name</FieldLabel>
            <Input
              id="org-name"
              value={organization.organizationName || ""}
              onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), organizationName: e.target.value } }))}
              placeholder="Organization name"
              disabled={loading}
            />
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
              value={organization.phone || ""}
              onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), phone: e.target.value } }))}
              placeholder="+1 (555) 123-4567"
              disabled={loading}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="org-contact-email">Contact Email</FieldLabel>
            <Input
              id="org-contact-email"
              value={organization.contactEmail || ""}
              onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), contactEmail: e.target.value } }))}
              placeholder="contact@example.org"
              disabled={loading}
            />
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
            </Field>
          </div>
        </div>

        <div className="mt-6">
          <Button onClick={onSaveOrganization} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<Lightbulb className="size-5" />}
        title="Tipping"
        subtitle="The tip slider's range, its starting percent, and the text donors see"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="tip-min">Min Tip %</FieldLabel>
            <Input
              id="tip-min"
              type="number"
              min={0}
              max={15}
              step={1}
              value={organization.tipMinPercent ?? 0}
              onChange={(e) => {
                const raw = e.target.value;
                const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipMinPercent: next } }));
              }}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">The donor cannot go below this.</p>
          </Field>

          <Field>
            <FieldLabel htmlFor="tip-max">Max Tip %</FieldLabel>
            <Input
              id="tip-max"
              type="number"
              min={0}
              max={15}
              step={1}
              value={organization.tipMaxPercent ?? 15}
              onChange={(e) => {
                const raw = e.target.value;
                const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipMaxPercent: next } }));
              }}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">The donor cannot go above this.</p>
          </Field>

          <Field>
            <FieldLabel htmlFor="tip-default">Default Tip %</FieldLabel>
            <Input
              id="tip-default"
              type="number"
              min={0}
              max={15}
              step={1}
              value={organization.tipDefaultPercent ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                const next = raw === "" ? 0 : Math.min(15, Math.max(0, Math.round(Number(raw))));
                onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipDefaultPercent: next } }));
              }}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">Where the slider starts. Must sit between Min and Max.</p>
          </Field>

          <Field>
            <FieldLabel htmlFor="tip-label">Tip Label</FieldLabel>
            <Input
              id="tip-label"
              value={organization.tipLabel || ""}
              onChange={(e) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), tipLabel: e.target.value } }))}
              placeholder="Platform Support Fees"
              disabled={loading}
            />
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

        <div className="mt-6">
          <Button onClick={onSaveOrganization} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<FileText className="size-5" />}
        title="Global Cause Dropdown"
        subtitle="One dropdown shown below the cause section on every advanced donation form"
      >
        <GlobalCauseDropdownEditor
          value={organization.causeDropdown || null}
          onChange={(newValue) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), causeDropdown: newValue } }))}
          disabled={loading}
        />
        <div className="mt-6">
          <Button onClick={onSaveOrganization} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<FileText className="size-5" />}
        title="Global Notes"
        subtitle="Custom fields that can be enabled on any form"
      >
        <CustomNotesEditor
          value={regularGlobalNotes}
          onChange={(newValue) => onChange?.((prev) => ({ ...prev, organization: { ...(prev?.organization || {}), globalNote: newValue } }))}
          disabled={loading}
          addButtonClassName="border-red-600/30 bg-red-600/5 text-red-700 hover:bg-red-600/10"
        />
        <div className="mt-6">
          <Button onClick={onSaveOrganization} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard icon={<Globe className="size-5" />} title="Localization" subtitle="Language preference">
        <div className="grid grid-cols-1 gap-4">
          <Field>
            <FieldLabel htmlFor="default-language">Default Language</FieldLabel>
            <AdminSelect
              id="default-language"
              value={localization.defaultLanguage || ""}
              onChange={(next) => onChange?.((prev) => ({ ...prev, localization: { ...(prev?.localization || {}), defaultLanguage: next } }))}
              disabled={loading}
              options={[
                { value: "", label: "Select language" },
                { value: "en", label: "English" },
                { value: "es", label: "Spanish" },
                { value: "ar", label: "Arabic" },
                { value: "fr", label: "French" },
              ]}
              className="w-full"
            />
          </Field>
        </div>

        <div className="mt-6">
          <Button onClick={onSaveLocalization} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<KeyRound className="size-5" />}
        title="Integrations"
        subtitle="Third-party keys used by the public site"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field>
              <FieldLabel htmlFor="google-maps-key">Google Maps API Key</FieldLabel>
              <Input
                id="google-maps-key"
                value={integrations.googleMapsApiKey || ""}
                onChange={(e) => onChange?.((prev) => ({ ...prev, integrations: { ...(prev?.integrations || {}), googleMapsApiKey: e.target.value } }))}
                placeholder="AIza…"
                disabled={loading}
              />
            </Field>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Powers the address autocomplete on the donation form. Enable “Places API” for this key and restrict it by HTTP referrer in Google Cloud. Without a key, donors type their address manually.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <Button onClick={onSaveIntegrations} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>
    </div>
  );
}

export default GeneralTab;
