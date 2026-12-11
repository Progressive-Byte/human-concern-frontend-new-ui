"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";

const ContentTab = ({
  groups = [],
  sourceKeys = [],
  sourceStrings = {},
  targetLanguages = [],
  translations = {},
  setString,
  translatedCount,
  runTranslate,
  translating = "",
  saving = false,
  onSave,
}) => {
  return (
    <Card className="hc-animate-fade-up gap-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">Website content</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            English is the source. Click Translate to auto-fill a language, then edit freely.
          </p>
        </div>
        <div className="text-sm text-muted-foreground">{sourceKeys.length} strings</div>
      </div>
      <div className="border-t" />

      <CardContent className="space-y-4 px-5 py-4">
        {!targetLanguages.length ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>
              Enable at least one non-default language in the Languages tab to translate content.
            </EmptyDescription>
          </Empty>
        ) : (
          <div className="space-y-2">
            {targetLanguages.map((l) => (
              <div key={l.code} className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
                <Badge variant="secondary" className="min-w-16 justify-center">{l.code}</Badge>
                <span className="text-sm text-muted-foreground">
                  {translatedCount(l.code)} / {sourceKeys.length} translated
                </span>
                <Button
                  size="sm"
                  className="ml-auto"
                  onClick={() => runTranslate(l.code)}
                  disabled={Boolean(translating)}
                >
                  {translating === l.code ? "Translating…" : "Translate"}
                </Button>
              </div>
            ))}
          </div>
        )}

        <Accordion multiple className="rounded-lg border">
          {groups.map(([group, keys]) => (
            <AccordionItem key={group} value={group} className="px-3">
              <AccordionTrigger>{group}</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3">
                  {keys.map((key) => (
                    <div key={key} className="rounded-lg border p-3">
                      <div className="text-xs font-semibold text-muted-foreground">{key}</div>
                      <div className="mt-1 text-sm text-foreground">{sourceStrings[key]}</div>
                      {targetLanguages.length ? (
                        <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
                          {targetLanguages.map((l) => (
                            <Input
                              key={l.code}
                              value={(translations[l.code] || {})[key] || ""}
                              onChange={(e) => setString(l.code, key, e.target.value)}
                              placeholder={`${l.code} translation`}
                              aria-label={`${l.code} translation for ${key}`}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <Button onClick={onSave} disabled={saving}>
          Save translations
        </Button>
      </CardContent>
    </Card>
  );
};

export default ContentTab;
