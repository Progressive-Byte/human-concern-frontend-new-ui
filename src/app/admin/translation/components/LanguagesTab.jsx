"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const LanguagesTab = ({
  languages = [],
  setLanguages,
  defaultLanguage,
  setDefaultLanguage,
  newLang,
  setNewLang,
  addLanguage,
  saving = false,
  onSave,
}) => {
  return (
    <Card className="hc-animate-fade-up gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-base">Languages</CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="space-y-4 px-5 py-4">
        <div className="space-y-2">
          {languages.map((l, i) => (
            <div key={l.code} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={l.enabled !== false}
                aria-label={`Enable ${l.code}`}
                onCheckedChange={(checked) =>
                  setLanguages((prev) => prev.map((x, k) => (k === i ? { ...x, enabled: Boolean(checked) } : x)))
                }
              />

              <Badge variant="secondary" className="min-w-16 justify-center">{l.code}</Badge>

              <Input
                value={l.name || ""}
                onChange={(e) =>
                  setLanguages((prev) => prev.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))
                }
                placeholder="Language name"
                aria-label={`${l.code} language name`}
                className="max-w-[220px]"
              />

              <div className="flex items-center gap-2">
                <Checkbox
                  id={`rtl-${l.code}`}
                  checked={Boolean(l.rtl)}
                  onCheckedChange={(checked) =>
                    setLanguages((prev) => prev.map((x, k) => (k === i ? { ...x, rtl: Boolean(checked) } : x)))
                  }
                />
                <Label htmlFor={`rtl-${l.code}`} className="text-muted-foreground">
                  Right-to-left
                </Label>
              </div>

              <RadioGroup
                value={defaultLanguage === l.code ? "default" : ""}
                onValueChange={() => setDefaultLanguage(l.code)}
                className="flex w-auto items-center gap-2"
              >
                <RadioGroupItem value="default" id={`default-${l.code}`} />
                <Label htmlFor={`default-${l.code}`} className="text-muted-foreground">
                  Default
                </Label>
              </RadioGroup>

              <Button
                variant="outline"
                size="sm"
                className="ml-auto text-destructive"
                disabled={l.code === "en"}
                onClick={() => setLanguages((prev) => prev.filter((_, k) => k !== i))}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-muted/50 p-4">
          <div className="mb-2 text-sm font-semibold text-foreground">Add a language</div>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              value={newLang.code}
              onChange={(e) => setNewLang((p) => ({ ...p, code: e.target.value }))}
              placeholder="es"
              aria-label="New language code"
              className="max-w-[100px]"
            />
            <Input
              value={newLang.name}
              onChange={(e) => setNewLang((p) => ({ ...p, name: e.target.value }))}
              placeholder="Spanish"
              aria-label="New language name"
              className="max-w-[220px]"
            />
            <div className="flex items-center gap-2">
              <Checkbox
                id="new-lang-rtl"
                checked={newLang.rtl}
                onCheckedChange={(checked) => setNewLang((p) => ({ ...p, rtl: Boolean(checked) }))}
              />
              <Label htmlFor="new-lang-rtl" className="text-muted-foreground">
                RTL
              </Label>
            </div>
            <Button type="button" onClick={addLanguage}>
              Add
            </Button>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          The default language is the fallback used when a visitor&apos;s language isn&apos;t enabled.
        </div>

        <Button onClick={onSave} disabled={saving}>
          Save
        </Button>
      </CardContent>
    </Card>
  );
};

export default LanguagesTab;
