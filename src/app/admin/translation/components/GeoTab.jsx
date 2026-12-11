"use client";

import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const GEO_MODES = [
  { value: "browser_then_country", label: "Browser language, then IP country" },
  { value: "browser", label: "Browser language only" },
  { value: "country", label: "IP country only" },
  { value: "off", label: "Off — always use the default language" },
];

const GeoTab = ({ geo = {}, setGeo, defaultLanguage, saving = false, onSave }) => {
  return (
    <Card className="hc-animate-fade-up gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-base">Geo Detection</CardTitle>
        <CardDescription>How the public website picks a language for a first-time visitor.</CardDescription>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="space-y-5 px-5 py-4">
        <div className="flex items-center gap-2">
          <Checkbox
            id="geo-enabled"
            checked={geo.enabled !== false}
            onCheckedChange={(checked) => setGeo((p) => ({ ...p, enabled: Boolean(checked) }))}
          />
          <Label htmlFor="geo-enabled">Enable language detection</Label>
        </div>

        <Field>
          <FieldLabel htmlFor="geo-mode">Detection method</FieldLabel>
          <AdminSelect
            id="geo-mode"
            value={geo.mode || "browser_then_country"}
            onChange={(next) => setGeo((p) => ({ ...p, mode: next }))}
            options={GEO_MODES}
            className="w-full"
          />
        </Field>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Checkbox
              id="geo-auto-switch"
              checked={geo.autoSwitch !== false}
              onCheckedChange={(checked) => setGeo((p) => ({ ...p, autoSwitch: Boolean(checked) }))}
            />
            <Label htmlFor="geo-auto-switch">Automatically switch to the detected language</Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="geo-remember-choice"
              checked={geo.rememberChoice !== false}
              onCheckedChange={(checked) => setGeo((p) => ({ ...p, rememberChoice: Boolean(checked) }))}
            />
            <Label htmlFor="geo-remember-choice">Remember the visitor&apos;s manual language choice</Label>
          </div>
        </div>

        <Field>
          <FieldLabel htmlFor="geo-country-header">Country header</FieldLabel>
          <Input
            id="geo-country-header"
            value={geo.countryHeader || ""}
            onChange={(e) => setGeo((p) => ({ ...p, countryHeader: e.target.value }))}
            placeholder="cf-ipcountry"
            className="max-w-[280px]"
          />
          <p className="text-xs text-muted-foreground">
            The header your CDN/host forwards with the visitor&apos;s ISO country (e.g. Cloudflare&apos;s
            <span className="font-semibold"> cf-ipcountry</span>). Leave blank to skip country detection.
          </p>
        </Field>

        <div className="text-sm text-muted-foreground">
          Fallback language: <span className="font-semibold text-foreground">{defaultLanguage}</span>
        </div>

        <Button onClick={onSave} disabled={saving}>
          Save
        </Button>
      </CardContent>
    </Card>
  );
};

export default GeoTab;
