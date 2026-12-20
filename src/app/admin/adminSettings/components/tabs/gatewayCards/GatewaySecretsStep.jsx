"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, KeyRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { serverApiBase } from "@/utils/constants";

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <Card className="gap-0 py-0 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        {icon ? (
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            {icon}
          </span>
        ) : null}
        <CardTitle className="text-sm">{title}</CardTitle>
        {subtitle ? <span className="text-xs text-muted-foreground">{subtitle}</span> : null}
      </div>
      <div className="border-t" />
      <CardContent className="px-4 py-4">{children}</CardContent>
    </Card>
  );
}

const GatewaySecretsStep = ({ provider, form, setForm, errors, isEdit, hasSavedWebhookSecret = false }) => {
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [webhookCopied, setWebhookCopied] = useState(false);
  const webhookPath = provider === "paypal" ? "donations/webhook/paypal" : "donations/webhook/stripe";
  const webhookBase = String(serverApiBase || "").replace(/\/+$/, "");
  const webhookUrl = `${webhookBase}/${webhookPath}?gwConfId=${encodeURIComponent(
    String(form.configurationId || "<this-gateway-configuration-id>")
  )}`;

  async function copyWebhook() {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 2000);
    } catch (_e) {
      setWebhookCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      {provider === "stripe" ? (
        <SectionCard
          icon={<KeyRound className="size-4" />}
          title="Stripe keys"
          subtitle="Find these in Stripe Dashboard → Developers → API keys."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field data-invalid={Boolean(errors?.apiKey)}>
              <FieldLabel htmlFor="gateway-api-key">Publishable key {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-api-key"
                value={form.apiKey || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), apiKey: e.target.value }))}
                placeholder="pk_live_xxxxxxxxxxxxxxxxxxxxxxxx"
                aria-invalid={Boolean(errors?.apiKey)}
              />
              <FieldError>{errors?.apiKey}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors?.secretKey)}>
              <FieldLabel htmlFor="gateway-secret-key">Secret key {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-secret-key"
                type="password"
                value={form.secretKey || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), secretKey: e.target.value }))}
                placeholder={isEdit ? "Leave empty to keep current key" : "Enter Stripe secret key"}
                aria-invalid={Boolean(errors?.secretKey)}
              />
              <FieldError>{errors?.secretKey}</FieldError>
            </Field>
          </div>

          <div className="mt-5 border-t pt-5">
            <div className="text-sm font-medium text-foreground">Webhook signing secret</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Add this endpoint in Stripe Dashboard → Developers → Webhooks → Add endpoint:
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code
                className="min-w-0 flex-1 truncate rounded-md border bg-muted/40 px-2.5 py-1.5 font-mono text-xs text-foreground"
                title={webhookUrl}
              >
                {webhookUrl}
              </code>
              <Button type="button" variant="outline" size="sm" onClick={copyWebhook} className="gap-1.5">
                {webhookCopied ? <Check /> : <Copy />}
                {webhookCopied ? "Copied" : "Copy"}
              </Button>
            </div>

            <div className="mt-4">
              <Field data-invalid={Boolean(errors?.webhookSigningSecret)}>
                <FieldLabel htmlFor="gateway-webhook-secret">
                  Signing secret {!isEdit || !hasSavedWebhookSecret ? "*" : ""}
                </FieldLabel>
                <Input
                  id="gateway-webhook-secret"
                  type="password"
                  value={form.webhookSigningSecret || ""}
                  onChange={(e) => setForm((p) => ({ ...(p || {}), webhookSigningSecret: e.target.value }))}
                  placeholder={isEdit && hasSavedWebhookSecret ? "Leave empty to keep saved secret" : "whsec_xxxxxxxxxxxxxxxxxxxxxxxx"}
                  aria-invalid={Boolean(errors?.webhookSigningSecret)}
                />
                <FieldDescription>
                  {isEdit && hasSavedWebhookSecret
                    ? "Starts with whsec_. Leave empty to keep the saved secret."
                    : "Starts with whsec_. Required so Stripe payment updates reach the site."}
                </FieldDescription>
                <FieldError>{errors?.webhookSigningSecret}</FieldError>
              </Field>
            </div>

            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">
                Which events should I select?
              </summary>
              <p className="mt-1">
                payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled,
                setup_intent.succeeded, setup_intent.setup_failed, charge.refunded, charge.refund.updated
              </p>
            </details>
          </div>
        </SectionCard>
      ) : null}

      {provider === "paypal" ? (
        <SectionCard
          icon={<KeyRound className="size-4" />}
          title="PayPal keys"
          subtitle="Copy from PayPal Developer → Apps & Credentials."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field data-invalid={Boolean(errors?.clientId)}>
              <FieldLabel htmlFor="gateway-client-id">Client ID {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-client-id"
                value={form.clientId || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), clientId: e.target.value }))}
                placeholder="AbCdEfGhIjKlMnOpQrStUvWxYz0123456789"
                aria-invalid={Boolean(errors?.clientId)}
              />
              <FieldDescription>Public app ID from PayPal.</FieldDescription>
              <FieldError>{errors?.clientId}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors?.clientSecret)}>
              <FieldLabel htmlFor="gateway-client-secret">Client secret {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-client-secret"
                type="password"
                value={form.clientSecret || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), clientSecret: e.target.value }))}
                placeholder={isEdit ? "Leave empty to keep current secret" : "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789"}
                aria-invalid={Boolean(errors?.clientSecret)}
              />
              <FieldDescription>Private key. Keep it secret.</FieldDescription>
              <FieldError>{errors?.clientSecret}</FieldError>
            </Field>
          </div>

          <div className="mt-5 border-t pt-5">
            <div className="text-sm font-medium text-foreground">Webhook</div>
            <p className="mt-1 text-xs text-muted-foreground">
              In PayPal Developer → Webhooks → Add webhook, paste this URL:
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code
                className="min-w-0 flex-1 truncate rounded-md border bg-muted/40 px-2.5 py-1.5 font-mono text-xs text-foreground"
                title={webhookUrl}
              >
                {webhookUrl}
              </code>
              <Button type="button" variant="outline" size="sm" onClick={copyWebhook} className="gap-1.5">
                {webhookCopied ? <Check /> : <Copy />}
                {webhookCopied ? "Copied" : "Copy"}
              </Button>
            </div>

            <div className="mt-4">
              <Field data-invalid={Boolean(errors?.webhookId)}>
                <FieldLabel htmlFor="gateway-webhook-id">Webhook ID *</FieldLabel>
                <Input
                  id="gateway-webhook-id"
                  value={form.webhookId || ""}
                  onChange={(e) => setForm((p) => ({ ...(p || {}), webhookId: e.target.value }))}
                  placeholder="0EL26188R1234567A"
                  aria-invalid={Boolean(errors?.webhookId)}
                />
                <FieldDescription>Copy it from the Webhook ID column in PayPal.</FieldDescription>
                <FieldError>{errors?.webhookId}</FieldError>
              </Field>
            </div>
          </div>
        </SectionCard>
      ) : null}

      <Collapsible open={optionalOpen} onOpenChange={setOptionalOpen}>
        <div className="rounded-lg border bg-card shadow-sm">
          <CollapsibleTrigger
            type="button"
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">Optional details</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Receipt description and internal notes. You can skip this.
              </div>
            </div>
            <ChevronDown
              className={`size-4 shrink-0 text-muted-foreground transition-transform ${optionalOpen ? "rotate-180" : ""}`}
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid grid-cols-1 gap-4 border-t p-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="gateway-description">Receipt description (optional)</FieldLabel>
                <Textarea
                  id="gateway-description"
                  value={form.description || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setForm((p) => ({ ...(p || {}), description: v.length > 500 ? v.slice(0, 500) : v }));
                  }}
                  placeholder="Example: Donations via Stripe"
                  className="min-h-[90px]"
                />
                <div className="text-right text-xs tabular-nums text-muted-foreground">
                  {String(form.description || "").length} / 500
                </div>
                <FieldDescription>May appear on donor receipts.</FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="gateway-notes">Internal notes (optional)</FieldLabel>
                <Textarea
                  id="gateway-notes"
                  value={form.adminNotes || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setForm((p) => ({ ...(p || {}), adminNotes: v.length > 5000 ? v.slice(0, 5000) : v }));
                  }}
                  placeholder="Example: Contact person, refund process, or finance team notes."
                  className="min-h-[90px]"
                />
                <div className="text-right text-xs tabular-nums text-muted-foreground">
                  {String(form.adminNotes || "").length} / 5000
                </div>
                <FieldDescription>Only admins see this. Never shown to donors.</FieldDescription>
              </Field>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </div>
  );
};

export default GatewaySecretsStep;
