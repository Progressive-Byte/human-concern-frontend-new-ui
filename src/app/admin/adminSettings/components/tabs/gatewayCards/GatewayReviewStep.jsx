"use client";

import { CheckCircle2 } from "lucide-react";
import { COUNTRY_LIST, CURRENCY_LIST, bpsToPercent, getProviderLabel } from "./constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function SectionCard({ title, children }) {
  return (
    <Card className="gap-0 shadow-sm">
      <CardHeader className="px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <CheckCircle2 className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
      </CardHeader>
      <div className="border-t" />
      <CardContent className="px-4 py-4">{children}</CardContent>
    </Card>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b pb-3 last:border-0 last:pb-0">
      <dt className="shrink-0 text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

function mask(str, keepStart = 6) {
  if (!str) return "";
  const s = String(str);
  if (s.length <= keepStart + 4) return s.slice(0, keepStart) + "•".repeat(Math.max(0, s.length - keepStart));
  return s.slice(0, keepStart) + "••••••" + s.slice(-4);
}

const GatewayReviewStep = ({ provider, form, effectiveEnv, isEdit }) => {
  const providerLabel = getProviderLabel(provider);
  const scaEntries = Object.entries(form.scaThresholdsByCurrency || {})
    .filter(([code]) => /^[A-Z]{3}$/.test(String(code)))
    .sort(([a], [b]) => a.localeCompare(b));
  const regionTags = Array.isArray(form.regionTags) ? form.regionTags.filter(Boolean) : [];
  const defaultFee = provider === "paypal" ? 349 : 290;
  const priority = Number(form.priority ?? 50);
  const feeBps = Number(form.feeBps ?? 0);
  const hasAdvanced = priority !== 50 || feeBps !== defaultFee || scaEntries.length > 0 || regionTags.length > 0;
  const hasExtra = Boolean(form.description || form.adminNotes);
  const country = COUNTRY_LIST.find((c) => c.code === form.merchantCountry);

  return (
    <div className="space-y-4">
      <SectionCard title="Card summary">
        <dl className="space-y-3">
          <Row label="Provider">
            <span className="font-bold text-foreground">{providerLabel}</span>
          </Row>
          <Row label="Card name">
            <span className="font-bold text-foreground">{form.name || "—"}</span>
          </Row>
          <Row label="Mode">
            <Badge
              variant="outline"
              className={
                effectiveEnv === "live"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }
            >
              {effectiveEnv === "live" ? "LIVE — real donations" : "TEST — fake payments"}
            </Badge>
          </Row>
          <Row label="Business country">
            {country ? (
              <span className="font-semibold text-foreground">
                {country.flag} {country.name}
              </span>
            ) : form.merchantCountry ? (
              <span className="font-semibold text-foreground">{form.merchantCountry}</span>
            ) : (
              <span className="text-muted-foreground">Not set</span>
            )}
          </Row>
          <Row label="Currencies">
            {(form.supportedCurrencies || []).length === 0 ? (
              <span className="text-xs text-muted-foreground">No currencies selected</span>
            ) : (
              <span className="flex flex-wrap justify-end gap-1">
                {(form.supportedCurrencies || []).map((cc) => {
                  const cur = CURRENCY_LIST.find((c) => c.code === cc);
                  const isDef = cc === form.defaultCurrency;
                  return (
                    <Badge key={cc} variant={isDef ? "default" : "outline"} className="gap-1 font-semibold">
                      <span>{cur?.flag || "🏳️"}</span>
                      {cc}
                      {isDef ? <span className="opacity-75">· default</span> : null}
                    </Badge>
                  );
                })}
              </span>
            )}
          </Row>
          <Row label="Default card">
            <span className={`font-bold ${form.isDefault ? "text-emerald-600" : "text-muted-foreground"}`}>
              {form.isDefault ? "Yes" : "No"}
            </span>
          </Row>
        </dl>
      </SectionCard>

      <SectionCard title="Keys">
        <dl className="space-y-3">
          {provider === "stripe" ? (
            <>
              <Row label="Publishable key">
                {form.apiKey ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.apiKey, 8)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Secret key">
                {form.secretKey ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.secretKey, 6)}</span>
                ) : isEdit ? (
                  <span className="font-semibold text-emerald-700">Kept from before</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Signing secret">
                {form.webhookSigningSecret ? (
                  <span className="font-mono text-xs font-bold text-foreground">
                    {mask(form.webhookSigningSecret, 6)}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">Not set (optional)</span>
                )}
              </Row>
            </>
          ) : null}

          {provider === "paypal" ? (
            <>
              <Row label="Client ID">
                {form.clientId ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.clientId, 6)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Client secret">
                {form.clientSecret ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.clientSecret, 6)}</span>
                ) : isEdit ? (
                  <span className="font-semibold text-emerald-700">Kept from before</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Webhook ID">
                {form.webhookId ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.webhookId, 4)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
            </>
          ) : null}
        </dl>
      </SectionCard>

      {hasAdvanced || hasExtra ? (
        <details className="rounded-lg border bg-card shadow-sm">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">
            Advanced & extra settings
          </summary>
          <div className="space-y-4 border-t p-4">
            {hasAdvanced ? (
              <dl className="space-y-3">
                <Row label="Priority">
                  <span className="font-semibold text-foreground">{priority}</span>
                </Row>
                <Row label="Processing fee">
                  <span className="font-semibold text-foreground">{bpsToPercent(feeBps)}%</span>
                </Row>
                {scaEntries.length > 0 ? (
                  <Row label="3D Secure limits">
                    <span className="flex flex-wrap justify-end gap-1">
                      {scaEntries.map(([code, amount]) => (
                        <Badge key={code} variant="outline" className="font-semibold tabular-nums">
                          {code} {(Number(amount) / 100).toFixed(2)}
                        </Badge>
                      ))}
                    </span>
                  </Row>
                ) : null}
                {regionTags.length > 0 ? (
                  <Row label="Regions">
                    <span className="flex flex-wrap justify-end gap-1">
                      {regionTags.map((tag) => (
                        <Badge key={tag} variant="outline">{tag}</Badge>
                      ))}
                    </span>
                  </Row>
                ) : null}
              </dl>
            ) : null}

            {form.description ? (
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Receipt description</div>
                <div className="mt-1 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm text-foreground">
                  {form.description}
                </div>
              </div>
            ) : null}

            {form.adminNotes ? (
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Internal notes</div>
                <div className="mt-1 whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  {form.adminNotes}
                </div>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}

      {effectiveEnv === "live" && feeBps === 0 ? (
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertDescription className="text-amber-800">
            <span className="font-bold">LIVE mode with 0% processing fee.</span> Check this is correct before saving.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};

export default GatewayReviewStep;
