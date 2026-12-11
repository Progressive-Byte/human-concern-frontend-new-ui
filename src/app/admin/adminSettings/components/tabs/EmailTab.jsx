"use client";

import { CheckCircle2, Mail, Save, Send, XCircle } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

const SOURCE_LABEL = {
  admin: "Configured",
  none: "Not configured",
};

const HOSTNAME_RE = /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mirrors the API validator (settingsValidators.emailPatchBody) plus the service's
// "host and From Email must be set together" rule.
export function validateSmtpConfig(email) {
  const errors = {};
  const host = String(email?.host || "").trim();
  const fromEmail = String(email?.fromEmail || "").trim();
  const portRaw = String(email?.port ?? "").trim();

  if (host && !HOSTNAME_RE.test(host)) {
    errors.host = "Enter a valid hostname (no protocol, port or path).";
  }
  if (host && !fromEmail) {
    errors.fromEmail = "From Email is required when an SMTP host is set.";
  }
  if (!host && fromEmail) {
    errors.host = "SMTP host is required when a From Email is set.";
  }

  const port = Number(portRaw);
  if (!portRaw) {
    errors.port = "Port is required.";
  } else if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.port = "Port must be a whole number between 1 and 65535.";
  }

  if (fromEmail && !EMAIL_RE.test(fromEmail)) {
    errors.fromEmail = "Enter a valid email address.";
  }

  if (String(email?.fromName || "").length > 120) errors.fromName = "Maximum 120 characters.";
  if (String(email?.username || "").length > 255) errors.username = "Maximum 255 characters.";
  if (String(email?.password || "").length > 255) errors.password = "Maximum 255 characters.";

  return errors;
}

function formatDateTime(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "";
  }
}

function FormField({ id, label, hint, error, children }) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : hint ? <FieldDescription>{hint}</FieldDescription> : null}
    </Field>
  );
}

const EmailTab = ({ value, resolved, testTo, onChangeTestTo, onChange, loading, saving, testing, onSave, onSendTest }) => {
  const email = value || {};
  const transport = resolved || {};
  const source = String(transport.source || "none");
  const passwordSet = Boolean(email.hasPassword);

  const errors = validateSmtpConfig(email);
  const hasErrors = Object.keys(errors).length > 0;
  const testToError = testTo && !EMAIL_RE.test(String(testTo).trim()) ? "Enter a valid email address." : "";

  const handleSave = () => {
    if (hasErrors) return;
    onSave?.();
  };

  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={<Mail className="size-5" />}
        title="SMTP Configuration"
        subtitle="The server this platform uses to send password resets, donation receipts and donor notifications"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField
            id="smtp-host"
            label="SMTP Host"
            hint="Required — email cannot be sent until a host and From Email are saved."
            error={errors.host}
          >
            <Input
              id="smtp-host"
              value={email.host || ""}
              onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), host: e.target.value }))}
              placeholder="smtp.example.com"
              aria-invalid={Boolean(errors.host)}
              disabled={loading}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="smtp-port" label="Port" error={errors.port}>
              <Input
                id="smtp-port"
                type="number"
                min={1}
                max={65535}
                value={email.port ?? 587}
                onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), port: e.target.value }))}
                placeholder="587"
                aria-invalid={Boolean(errors.port)}
                disabled={loading}
              />
            </FormField>
            <div className="flex items-end pb-1">
              <div className="flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <span className="text-sm text-foreground">TLS / SSL</span>
                <Switch
                  checked={Boolean(email.secure)}
                  disabled={loading}
                  onCheckedChange={(next) => onChange?.((prev) => ({ ...(prev || {}), secure: Boolean(next) }))}
                />
              </div>
            </div>
          </div>

          <FormField
            id="smtp-username"
            label="Username"
            hint="Leave blank for relays that authenticate by IP."
            error={errors.username}
          >
            <Input
              id="smtp-username"
              value={email.username || ""}
              onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), username: e.target.value }))}
              placeholder="mailer@example.com"
              autoComplete="off"
              aria-invalid={Boolean(errors.username)}
              disabled={loading}
            />
          </FormField>

          <FormField
            id="smtp-password"
            label="Password"
            hint={passwordSet
              ? `A password is saved (••••${email.passwordLast4 || ""}). Leave blank to keep it.`
              : "Stored encrypted. Leave blank to keep the current value."}
            error={errors.password}
          >
            <Input
              id="smtp-password"
              type="password"
              value={email.password || ""}
              onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), password: e.target.value }))}
              placeholder={passwordSet ? "••••••••" : "SMTP password"}
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              disabled={loading}
            />
          </FormField>

          <FormField
            id="smtp-from-name"
            label="From Name"
            hint="Defaults to your organization name from the General tab."
            error={errors.fromName}
          >
            <Input
              id="smtp-from-name"
              value={email.fromName || ""}
              onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), fromName: e.target.value }))}
              placeholder="Helping Hands"
              aria-invalid={Boolean(errors.fromName)}
              disabled={loading}
            />
          </FormField>

          <FormField
            id="smtp-from-email"
            label="From Email"
            hint="Required — this is the address donors see."
            error={errors.fromEmail}
          >
            <Input
              id="smtp-from-email"
              type="email"
              value={email.fromEmail || ""}
              onChange={(e) => onChange?.((prev) => ({ ...(prev || {}), fromEmail: e.target.value }))}
              placeholder="no-reply@example.com"
              aria-invalid={Boolean(errors.fromEmail)}
              disabled={loading}
            />
          </FormField>
        </div>

        <div className="mt-6">
          <Button onClick={handleSave} disabled={saving || loading || hasErrors} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={<CheckCircle2 className="size-5" />}
        title="Delivery status"
        subtitle="What the platform is actually using right now, and a way to verify it"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border px-4 py-3">
            <div className="text-xs text-muted-foreground">Source</div>
            <div className="mt-1 text-sm font-semibold text-foreground">{SOURCE_LABEL[source] || source}</div>
          </div>
          <div className="rounded-lg border px-4 py-3">
            <div className="text-xs text-muted-foreground">Driver</div>
            <div className="mt-1 text-sm font-semibold text-foreground">{transport.driver || "—"}</div>
          </div>
          <div className="rounded-lg border px-4 py-3">
            <div className="text-xs text-muted-foreground">Server</div>
            <div className="mt-1 text-sm font-semibold text-foreground">
              {transport.host ? `${transport.host}${transport.port ? `:${transport.port}` : ""}` : "—"}
            </div>
          </div>
          <div className="rounded-lg border px-4 py-3">
            <div className="text-xs text-muted-foreground">From</div>
            <div className="mt-1 truncate text-sm font-semibold text-foreground" title={transport.from || ""}>
              {transport.from || "—"}
            </div>
          </div>
        </div>

        {email.lastTestAt ? (
          email.lastTestOk ? (
            <Alert className="mt-4 border-emerald-500/30 bg-emerald-500/10 text-emerald-700">
              <CheckCircle2 />
              <AlertDescription className="text-emerald-700">
                Last test email sent successfully to {email.lastTestTo || "—"} on {formatDateTime(email.lastTestAt)}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert variant="destructive" className="mt-4">
              <XCircle />
              <AlertDescription>
                Last test email failed to {email.lastTestTo || "—"} on {formatDateTime(email.lastTestAt)}
                {email.lastTestError ? <div className="mt-1">{email.lastTestError}</div> : null}
              </AlertDescription>
            </Alert>
          )
        ) : null}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <FormField
              id="smtp-test-to"
              label="Send test to"
              hint="Leave blank to use the From Email / organization contact."
              error={testToError}
            >
              <Input
                id="smtp-test-to"
                type="email"
                value={testTo || ""}
                onChange={(e) => onChangeTestTo?.(e.target.value)}
                placeholder="you@example.com"
                aria-invalid={Boolean(testToError)}
                disabled={loading || testing}
              />
            </FormField>
          </div>
          <Button onClick={onSendTest} disabled={testing || loading || Boolean(testToError)} className="gap-2">
            <Send />
            {testing ? "Sending…" : "Send test email"}
          </Button>
        </div>
      </SettingsSectionCard>
    </div>
  );
};

export default EmailTab;
