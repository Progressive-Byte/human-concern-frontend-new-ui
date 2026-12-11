"use client";

import { useRef } from "react";
import { Palette, Save, Upload } from "lucide-react";
import { siteUrl } from "@/utils/constants";
import SettingsSectionCard from "../SettingsSectionCard";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

function normalizeHex(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v;
  if (/^#[0-9a-fA-F]{3}$/.test(v)) return v;
  if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v}`;
  if (/^[0-9a-fA-F]{3}$/.test(v)) return `#${v}`;
  return v;
}

function ColorPickerField({ label, value, onChange, disabled }) {
  const hex = normalizeHex(value);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(hex) || /^#[0-9a-fA-F]{3}$/.test(hex) ? hex : "#ffffff";

  return (
    <div>
      <div className="mb-2 text-sm font-medium text-foreground">{label}</div>
      <div className="flex items-center gap-3">
        <div className="relative size-10 shrink-0 rounded-lg border" style={{ backgroundColor: safeColor }}>
          <input
            type="color"
            value={safeColor}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={disabled}
            aria-label={`${label} picker`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
        </div>
        <Input
          value={hex}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="#0ea5e9"
          disabled={disabled}
          aria-label={`${label} value`}
        />
      </div>
    </div>
  );
}

function resolveBrandingSrc(path) {
  const p = String(path || "");
  if (!p) return "";
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  if (p.startsWith("/")) return `${siteUrl}${p}`;
  return p;
}

/**
 * One brand-image slot (picker + optional preview). Rendered twice — the logo and the favicon are
 * separate uploads feeding separate places, so they get the same UI without sharing state.
 */
function ImageUploadField({
  label,
  hint,
  uploadLabel,
  previewAlt,
  previewSize = "h-12",
  path,
  busy,
  disabled,
  inputRef,
  onUpload,
  onRemove,
}) {
  const src = resolveBrandingSrc(path);
  return (
    <div>
      <div className="text-sm font-semibold text-foreground">{label}</div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Upload className="size-5" />
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload?.(f);
            e.target.value = "";
          }}
        />

        <Button type="button" variant="outline" onClick={() => inputRef.current?.click?.()} disabled={disabled || busy}>
          {uploadLabel}
        </Button>

        {path ? (
          <Button type="button" variant="outline" onClick={onRemove} disabled={disabled || busy}>
            Remove
          </Button>
        ) : null}
      </div>

      {src ? (
        <div className="mt-4">
          <img
            src={src}
            alt={previewAlt}
            className={`w-auto rounded-lg border bg-white p-2 ${previewSize}`}
          />
        </div>
      ) : null}
    </div>
  );
}

const BrandingTab = ({ value, onChange, loading, saving, logoBusy, onUploadLogo, onRemoveLogo, faviconBusy, onUploadFavicon, onRemoveFavicon, onSave }) => {
  const v = value || {};
  const branding = v?.branding && typeof v.branding === "object" ? v.branding : v;
  const logoRef = useRef(null);
  const faviconRef = useRef(null);

  const logoPath = branding?.logo?.path ? String(branding.logo.path) : "";
  const faviconPath = branding?.favicon?.path ? String(branding.favicon.path) : "";

  const primaryColor = String(branding?.primaryColor || "");
  const accentColor = String(branding?.accentColor || "");
  const donationPrimaryColor = String(branding?.donationPrimaryColor || "");
  const progressBarColor = String(branding?.progressBarColor || "");
  const showProgressBar = branding?.showProgressBar !== false;
  const showStepIndicator = branding?.showStepIndicator !== false;
  const customCss = String(branding?.customCss || "");

  function updateBranding(patch) {
    onChange?.((prev) => {
      const p = prev || {};
      if (p?.branding && typeof p.branding === "object") {
        return { ...p, branding: { ...p.branding, ...patch } };
      }
      return { ...p, ...patch };
    });
  }

  return (
    <SettingsSectionCard
      icon={<Palette className="size-5" />}
      title="Branding"
      subtitle="Customize your platform appearance"
    >
      <div className="space-y-6">
        <ImageUploadField
          label="Logo"
          hint="Shown in the site header, footer and admin sidebar."
          uploadLabel="Upload Logo"
          previewAlt="Branding logo"
          previewSize="h-12"
          path={logoPath}
          busy={logoBusy}
          disabled={loading}
          inputRef={logoRef}
          onUpload={onUploadLogo}
          onRemove={onRemoveLogo}
        />

        <ImageUploadField
          label="Favicon"
          hint="The small icon shown in the browser tab."
          uploadLabel="Upload Favicon"
          previewAlt="Branding favicon"
          previewSize="h-12 w-12"
          path={faviconPath}
          busy={faviconBusy}
          disabled={loading}
          inputRef={faviconRef}
          onUpload={onUploadFavicon}
          onRemove={onRemoveFavicon}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ColorPickerField
            label="Primary Color"
            value={primaryColor}
            disabled={loading}
            onChange={(next) => updateBranding({ primaryColor: next })}
          />

          <ColorPickerField
            label="Accent Color"
            value={accentColor}
            disabled={loading}
            onChange={(next) => updateBranding({ accentColor: next })}
          />
        </div>

        <div className="rounded-lg bg-muted/50 p-4">
          <div className="text-sm font-semibold text-foreground">Donation Form</div>
          <p className="mt-1 text-xs text-muted-foreground">
            Used only on the donation steps. Leave empty to use the Primary Color.
          </p>
          <div className="mt-3">
            <ColorPickerField
              label="Donation form primary color"
              value={donationPrimaryColor}
              disabled={loading}
              onChange={(next) => updateBranding({ donationPrimaryColor: next })}
            />
          </div>

          <div className="mt-4">
            <ColorPickerField
              label="Header progress bar color"
              value={progressBarColor}
              disabled={loading}
              onChange={(next) => updateBranding({ progressBarColor: next })}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              The fill of the sticky bar at the top of every donation step. Leave empty to use the
              donation form primary color.
            </p>

            <div className="mt-4 flex items-start justify-between gap-4 rounded-lg border px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">Show header progress bar</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Turn off to hide the bar on the donation form. The form name and the percentage
                  text stay visible.
                </p>
              </div>
              <Switch
                aria-label="Show header progress bar"
                checked={showProgressBar}
                disabled={loading}
                onCheckedChange={(next) => updateBranding({ showProgressBar: next })}
              />
            </div>

            <div className="mt-3 flex items-start justify-between gap-4 rounded-lg border px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">Show step indicator</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  The numbered dots above the form. Turn off to hide them on the donation steps.
                </p>
              </div>
              <Switch
                aria-label="Show step indicator"
                checked={showStepIndicator}
                disabled={loading}
                onCheckedChange={(next) => updateBranding({ showStepIndicator: next })}
              />
            </div>
          </div>
        </div>

        <Field>
          <FieldLabel htmlFor="branding-custom-css">Custom CSS</FieldLabel>
          <Textarea
            id="branding-custom-css"
            value={customCss}
            onChange={(e) => updateBranding({ customCss: e.target.value })}
            placeholder="/* Add custom CSS here */"
            disabled={loading}
            className="min-h-[120px]"
          />
        </Field>

        <div>
          <Button onClick={onSave} disabled={saving || loading} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
export default BrandingTab;
