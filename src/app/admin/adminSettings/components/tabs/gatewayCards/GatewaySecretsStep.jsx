"use client";

import { KeyRound, Settings2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <Card className="gap-0 shadow-sm">
      <CardHeader className="px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {icon ? <span className="inline-flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">{icon}</span> : null}
          {title}
        </CardTitle>
        {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
      </CardHeader>
      <div className="border-t" />
      <CardContent className="px-4 py-4">{children}</CardContent>
    </Card>
  );
}

const GatewaySecretsStep = ({ provider, providerLabel, form, setForm, errors, isEdit }) => {
  const origin = typeof window !== "undefined" ? new URL(window.location.origin).origin : "";
  const webhookUrl = `${origin}/api/v1/donations/webhook/stripe${
    form.configurationId ? `?gwConfId=${String(form.configurationId)}` : "?gwConfId=<this-gateway-configuration-id>"
  }`;

  return (
    <div className="space-y-4">
      {provider === "stripe" ? (
        <SectionCard
          icon={<KeyRound className="size-4" />}
          title="Stripe API Credentials"
          subtitle="Copy from Stripe Dashboard → Developers → API keys"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field data-invalid={Boolean(errors?.apiKey)}>
              <FieldLabel htmlFor="gateway-api-key">Publishable Key {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-api-key"
                value={form.apiKey || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), apiKey: e.target.value }))}
                placeholder="pk_live_xxxxxxxxxxxxxxxxxxxxxxxx"
                aria-invalid={Boolean(errors?.apiKey)}
              />
              <FieldDescription>starts with pk_...</FieldDescription>
              <FieldError>{errors?.apiKey}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors?.secretKey)}>
              <FieldLabel htmlFor="gateway-secret-key">Secret Key {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-secret-key"
                type="password"
                value={form.secretKey || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), secretKey: e.target.value }))}
                placeholder={isEdit ? "•••••••••••• (re-enter to change)" : "Enter Stripe secret key"}
                aria-invalid={Boolean(errors?.secretKey)}
              />
              <FieldDescription>starts with sk_...</FieldDescription>
              <FieldError>{errors?.secretKey}</FieldError>
            </Field>
          </div>

          <div className="mt-6 border-t pt-6">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Webhook Signing Secret
            </div>
            <Alert className="mb-4">
              <AlertDescription>
                <div className="font-semibold text-foreground">
                  Register this endpoint URL in Stripe Dashboard → Developers → Webhooks → Add endpoint
                </div>
                <div className="mt-1 break-all font-mono text-xs text-foreground">{webhookUrl}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Select events to send: <span className="font-semibold">payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled, setup_intent.succeeded, setup_intent.setup_failed, charge.refunded, charge.refund.updated</span>.
                  After you click <span className="font-semibold">Add endpoint</span> in Stripe, copy the generated <span className="font-mono">whsec_...</span> signing secret and paste it below.
                </div>
              </AlertDescription>
            </Alert>

            <Field data-invalid={Boolean(errors?.webhookSigningSecret)}>
              <FieldLabel htmlFor="gateway-webhook-secret">Signing Secret</FieldLabel>
              <Input
                id="gateway-webhook-secret"
                type="password"
                value={form.webhookSigningSecret || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), webhookSigningSecret: e.target.value }))}
                placeholder="whsec_xxxxxxxxxxxxxxxxxxxxxxxx"
                aria-invalid={Boolean(errors?.webhookSigningSecret)}
              />
              <FieldDescription>Must start with whsec_</FieldDescription>
              <FieldError>{errors?.webhookSigningSecret}</FieldError>
            </Field>
          </div>
        </SectionCard>
      ) : null}

      {provider === "paypal" ? (
        <SectionCard
          icon={<KeyRound className="size-4" />}
          title="PayPal App Credentials"
          subtitle="Copy from PayPal Developer → Apps & Credentials"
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
              <FieldError>{errors?.clientId}</FieldError>
            </Field>
            <Field data-invalid={Boolean(errors?.clientSecret)}>
              <FieldLabel htmlFor="gateway-client-secret">Client Secret {!isEdit ? "*" : ""}</FieldLabel>
              <Input
                id="gateway-client-secret"
                type="password"
                value={form.clientSecret || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), clientSecret: e.target.value }))}
                placeholder={isEdit ? "•••••••••••• (re-enter to change)" : "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789"}
                aria-invalid={Boolean(errors?.clientSecret)}
              />
              <FieldError>{errors?.clientSecret}</FieldError>
            </Field>
          </div>

          <div className="mt-6 border-t pt-6">
            <Field data-invalid={Boolean(errors?.webhookId)}>
              <FieldLabel htmlFor="gateway-webhook-id">Webhook ID *</FieldLabel>
              <Input
                id="gateway-webhook-id"
                value={form.webhookId || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), webhookId: e.target.value }))}
                placeholder="0EL26188R1234567A"
                aria-invalid={Boolean(errors?.webhookId)}
              />
              <FieldError>{errors?.webhookId}</FieldError>
            </Field>
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        icon={<Settings2 className="size-4" />}
        title="Advanced Options"
        subtitle="Defaults + operator notes (never exposed public)"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-4">
            <Checkbox
              id="gateway-default-config"
              checked={Boolean(form.isDefault)}
              onCheckedChange={(checked) => setForm((p) => ({ ...(p || {}), isDefault: Boolean(checked) }))}
            />
            <Label htmlFor="gateway-default-config" className="block cursor-pointer font-normal">
              <div className="text-sm font-semibold text-foreground">Default configuration</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                This {providerLabel} card will be used when no explicit default is set.
              </div>
            </Label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="gateway-description">Description (donor-facing)</FieldLabel>
              <Textarea
                id="gateway-description"
                value={form.description || ""}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((p) => ({ ...(p || {}), description: v.length > 500 ? v.slice(0, 500) : v }));
                }}
                placeholder="e.g. Primary card for EU donors via Stripe Payments Europe GmbH"
                className="min-h-[90px]"
              />
              <div className="text-right text-xs tabular-nums text-muted-foreground">
                {String(form.description || "").length} / 500
              </div>
              <FieldDescription>Optional. Max 500 chars. May appear on donor receipts.</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="gateway-notes">Admin Notes (internal only)</FieldLabel>
              <Textarea
                id="gateway-notes"
                value={form.adminNotes || ""}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((p) => ({ ...(p || {}), adminNotes: v.length > 5000 ? v.slice(0, 5000) : v }));
                }}
                placeholder="e.g. Owned by Finance team (John). Ops contact: ops@example.com. EU cut-off 4:30pm CET. SLA for refunds is T+1."
                className="min-h-[90px]"
              />
              <div className="text-right text-xs tabular-nums text-muted-foreground">
                {String(form.adminNotes || "").length} / 5000
              </div>
              <FieldDescription>Optional. Max 5,000 chars. Never shown public.</FieldDescription>
            </Field>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};

export default GatewaySecretsStep;
