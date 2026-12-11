"use client";

import { CheckCircle2, Link2 } from "lucide-react";
import { COUNTRY_LIST, CURRENCY_LIST, bpsToPercent } from "./constants";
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

function Stat({ label, value, tone }) {
  const toneCls =
    tone === "good"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : tone === "warn"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-card text-foreground";
  return (
    <div className={`rounded-lg border px-4 py-3 ${toneCls}`}>
      <div className="text-xs font-semibold uppercase tracking-wide opacity-75">{label}</div>
      <div className="mt-0.5 text-sm font-bold">{value}</div>
    </div>
  );
}

function Row({ label, value, children, ok }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b pb-3 last:border-0 last:pb-0">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="text-right">
        {children ?? (
          <span className={`font-bold ${ok ? "text-foreground" : "text-muted-foreground"}`}>{value}</span>
        )}
      </dd>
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
  const scaEntries = Object.entries(form.scaThresholdsByCurrency || {})
    .filter(([code]) => /^[A-Z]{3}$/.test(String(code)))
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="space-y-4">
      <SectionCard title="Review & Confirm">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Name" value={form.name || "—"} />
          <Stat
            label="Environment"
            value={effectiveEnv === "live" ? "Live" : "Test"}
            tone={effectiveEnv === "live" ? "warn" : "good"}
          />
          <Stat label="Priority" value={String(form.priority ?? 50) + " / 100"} />
          <Stat label="Fee" value={bpsToPercent(form.feeBps) + "%"} />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Double-check everything below. Click Create when ready.
        </p>
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SectionCard title="Jurisdiction">
          <dl className="space-y-3">
            <Row label="Merchant Country" ok={Boolean(form.merchantCountry)}>
              {form.merchantCountry ? (
                (() => {
                  const c = COUNTRY_LIST.find((x) => x.code === form.merchantCountry);
                  return c ? (
                    <span className="inline-flex items-center gap-2 font-bold text-foreground">
                      <span className="text-base leading-none">{c.flag}</span>
                      {c.name} <span className="text-muted-foreground">({c.code})</span>
                    </span>
                  ) : (
                    <span className="font-bold">{form.merchantCountry}</span>
                  );
                })()
              ) : (
                <span className="text-muted-foreground">Not set</span>
              )}
            </Row>
            <Row label="SCA Threshold" ok>
              {scaEntries.length ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {scaEntries.map(([code, amount]) => (
                    <Badge key={code} variant="outline" className="font-semibold tabular-nums">
                      {code} {(Number(amount) / 100).toFixed(2)}
                    </Badge>
                  ))}
                </span>
              ) : (
                <span className="text-muted-foreground">No threshold</span>
              )}
            </Row>
            <Row label="Default card" ok>
              <span className={`font-bold ${form.isDefault ? "text-emerald-600" : "text-muted-foreground"}`}>
                {form.isDefault ? "✓ Yes — this will be the default" : "No"}
              </span>
            </Row>
          </dl>
        </SectionCard>

        <SectionCard title={`Currencies (${form.supportedCurrencies?.length || 0})`}>
          <div className="flex flex-wrap gap-2">
            {(form.supportedCurrencies || []).length === 0 ? (
              <span className="text-xs text-muted-foreground">No currencies added yet</span>
            ) : (
              (form.supportedCurrencies || []).map((cc) => {
                const cur = CURRENCY_LIST.find((c) => c.code === cc);
                const isDefault = cc === form.defaultCurrency;
                return (
                  <Badge key={cc} variant={isDefault ? "default" : "outline"} className="gap-1.5 py-1.5 font-bold">
                    <span className="text-sm leading-none">{cur?.flag || "🏳️"}</span>
                    {cc}
                    {isDefault ? <span className="opacity-75">· DEFAULT</span> : ""}
                  </Badge>
                );
              })
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Credentials Summary">
        <dl className="space-y-3.5">
          {provider === "stripe" ? (
            <>
              <Row label="Publishable Key" ok={Boolean(form.apiKey)}>
                {form.apiKey ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.apiKey, 8)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Secret Key" ok={Boolean(form.secretKey) || isEdit}>
                {form.secretKey || isEdit ? (
                  <span className="font-bold text-emerald-700">
                    {form.secretKey ? (
                      <span className="font-mono text-xs">{mask(form.secretKey, 6)}</span>
                    ) : isEdit ? (
                      "✓ Will preserve existing value"
                    ) : (
                      ""
                    )}
                  </span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
            </>
          ) : null}

          {provider === "paypal" ? (
            <>
              <Row label="Client ID" ok={Boolean(form.clientId)}>
                {form.clientId ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.clientId, 6)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Client Secret" ok={Boolean(form.clientSecret) || isEdit}>
                {form.clientSecret || isEdit ? (
                  <span className="font-bold text-emerald-700">
                    {form.clientSecret ? (
                      <span className="font-mono text-xs">{mask(form.clientSecret, 6)}</span>
                    ) : (
                      "✓ Will preserve existing value"
                    )}
                  </span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              <Row label="Webhook ID" ok={Boolean(form.webhookId)}>
                {form.webhookId ? (
                  <span className="font-mono text-xs font-bold text-foreground">{mask(form.webhookId, 4)}</span>
                ) : (
                  <span className="font-bold text-destructive">Missing</span>
                )}
              </Row>
              {form.webhookUrl ? (
                <Row label="Webhook URL (legacy)" ok>
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 align-middle">
                    <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="max-w-[280px] truncate font-mono text-xs text-muted-foreground" title={String(form.webhookUrl || "")}>
                      {String(form.webhookUrl || "")}
                    </span>
                  </span>
                </Row>
              ) : null}
            </>
          ) : null}
        </dl>
      </SectionCard>

      {form.description ? (
        <SectionCard title="Donor-Facing Description">
          <div className="whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm text-foreground">
            {form.description}
          </div>
        </SectionCard>
      ) : null}

      {form.adminNotes ? (
        <SectionCard title="Internal Admin Notes">
          <div className="whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {form.adminNotes}
          </div>
        </SectionCard>
      ) : null}

      {effectiveEnv === "live" && Number(form.feeBps) === 0 ? (
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertDescription className="text-amber-800">
            <span className="font-bold">⚠ LIVE mode with 0% processing fee —</span> confirm this is intentional before saving.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};

export default GatewayReviewStep;
