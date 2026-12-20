"use client";

import { useMemo, useRef, useState } from "react";
import { PROVIDERS, getProviderLabel, getConfigId } from "./constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle } from "lucide-react";
import GatewayBasicsStep from "./GatewayBasicsStep";
import GatewaySecretsStep from "./GatewaySecretsStep";
import GatewayReviewStep from "./GatewayReviewStep";

const STEPS = [
  { key: "basics", label: "Basics", desc: "Provider, name, mode & currencies" },
  { key: "secrets", label: "Keys", desc: "API keys & webhook" },
  { key: "review", label: "Review", desc: "Check & save" },
];

const BASICS_ERROR_KEYS = ["name", "merchantCountry", "regionTags", "feeBps"];
const SECRET_ERROR_KEYS = [
  "apiKey",
  "secretKey",
  "webhookSigningSecret",
  "clientId",
  "clientSecret",
  "webhookId",
];

function stepForErrors(errs) {
  const keys = Object.keys(errs || {});
  if (keys.some((k) => BASICS_ERROR_KEYS.includes(k) || k.startsWith("sca_"))) return 0;
  if (keys.some((k) => SECRET_ERROR_KEYS.includes(k))) return 1;
  return null;
}

function generateGatewayConfigId() {
  try {
    if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(12);
      globalThis.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (_e) {
    /* fall through */
  }
  let out = "";
  while (out.length < 24) out += Math.floor(Math.random() * 16).toString(16);
  return out;
}

function getInitialForm(provider, config) {
  const configurationId = getConfigId(config) || generateGatewayConfigId();
  const name = String(config?.name || config?.label || config?.title || config?.displayName || "").trim();
  const priority = Number(config?.priority ?? 50);
  const supportedCurrencies = Array.isArray(config?.supportedCurrencies)
    ? [...config.supportedCurrencies]
    : ["USD"];
  const defaultCurrency = String(config?.defaultCurrency || supportedCurrencies[0] || "").trim();
  const regionTags = Array.isArray(config?.regionTags)
    ? config.regionTags.map((t) => String(t || "").trim()).filter(Boolean).slice(0, 20)
    : [];
  const p = String(provider || "").toLowerCase();
  const defaultFee = p === "paypal" ? 349 : 290;
  const feeBps = Number(config?.feeBps ?? defaultFee);
  const merchantCountry = String(config?.merchantCountry || "").trim();

  let scaThresholdsByCurrency = {};
  if (config && typeof config.scaThresholdsByCurrency === "object" && config.scaThresholdsByCurrency !== null) {
    Object.entries(config.scaThresholdsByCurrency).forEach(([k, v]) => {
      const code = String(k || "").toUpperCase().trim();
      if (/^[A-Z]{3}$/.test(code)) {
        const n = Number(v);
        if (!Number.isNaN(n) && Number.isFinite(n) && n >= 0) {
          scaThresholdsByCurrency[code] = Math.trunc(n);
        }
      }
    });
  } else if (config?.scaThresholdAmountMinor != null) {
    const legacyCurrency = String(config?.scaThresholdCurrency || "").toUpperCase().trim();
    const legacyAmount = Number(config.scaThresholdAmountMinor);
    if (/^[A-Z]{3}$/.test(legacyCurrency) && !Number.isNaN(legacyAmount) && legacyAmount >= 0) {
      scaThresholdsByCurrency[legacyCurrency] = Math.trunc(legacyAmount);
    }
  }

  const environment = String(config?.environment || "LIVE").toUpperCase();
  const description = String(config?.description || "").trim();
  const adminNotes = String(config?.adminNotes || "").trim();
  const isDefault = Boolean(config?.isDefault ?? config?.default ?? false);

  const base = {
    configurationId,
    name,
    priority: isNaN(priority) || priority < 0 ? 50 : Math.min(100, priority),
    regionTags,
    supportedCurrencies,
    defaultCurrency,
    feeBps: isNaN(feeBps) || feeBps < 0 ? 0 : Math.min(5000, feeBps),
    merchantCountry,
    scaThresholdsByCurrency,
    environment: environment === "LIVE" ? "LIVE" : "TEST",
    description,
    adminNotes,
    isDefault,
  };

  if (provider === "stripe") {
    return {
      ...base,
      apiKey: String(config?.apiKey || "").trim(),
      secretKey: "",
      webhookSigningSecret: "",
    };
  }

  if (provider === "paypal") {
    return {
      ...base,
      clientId: String(config?.clientId || "").trim(),
      clientSecret: "",
      webhookId: String(config?.webhookId || "").trim(),
    };
  }

  return base;
}

function cleanInput(raw, { allowNewlines = false } = {}) {
  let s = String(raw ?? "");
  if (allowNewlines) {
    s = s.replace(/[\u200B-\u200D\uFEFF]/g, "");
  } else {
    s = s.replace(/[\u200B-\u200D\uFEFF\s]/g, " ");
  }
  s = s.replace(/^[`\s]+|[`\s]+$/g, "");
  return s;
}

function buildConfigurationPayload(provider, form) {
  const payload = {};
  const configurationId = cleanInput(form?.configurationId);
  const name = cleanInput(form?.name);
  if (configurationId) payload.configurationId = configurationId;
  payload.name = name;

  const priority = Number(form?.priority ?? 50);
  payload.priority = isNaN(priority) ? 50 : Math.min(100, Math.max(0, priority));

  const regionTagsRaw = Array.isArray(form?.regionTags) ? form.regionTags : [];
  const regionTags = regionTagsRaw
    .map((t) => cleanInput(t))
    .filter((t) => t.length > 0 && t.length <= 20)
    .slice(0, 20);
  payload.regionTags = regionTags;

  payload.supportedCurrencies = Array.isArray(form?.supportedCurrencies)
    ? form.supportedCurrencies.map((c) => cleanInput(c).toUpperCase()).filter((c) => /^[A-Z]{3}$/.test(c))
    : [];
  payload.defaultCurrency = cleanInput(form?.defaultCurrency).toUpperCase();

  const feeBps = Number(form?.feeBps ?? 0);
  payload.feeBps = isNaN(feeBps) ? 0 : Math.min(5000, Math.max(0, feeBps));
  payload.merchantCountry = cleanInput(form?.merchantCountry).toUpperCase();

  const scaMap = {};
  if (form && typeof form.scaThresholdsByCurrency === "object" && form.scaThresholdsByCurrency !== null) {
    Object.entries(form.scaThresholdsByCurrency).forEach(([k, v]) => {
      const code = cleanInput(k).toUpperCase();
      if (!/^[A-Z]{3}$/.test(code)) return;
      const n = Number(v);
      if (n === "" || n == null || Number.isNaN(n)) return;
      if (n < 0) return;
      scaMap[code] = Math.trunc(n);
    });
  }
  payload.scaThresholdsByCurrency = scaMap;

  let env = cleanInput(form?.environment || "LIVE").toUpperCase();
  env = env.toLowerCase();
  if (env !== "live" && env !== "test") env = "test";
  payload.environment = env;
  payload.description = cleanInput(form?.description, { allowNewlines: true }).slice(0, 500);
  const adminNotesRaw = cleanInput(form?.adminNotes, { allowNewlines: true });
  payload.adminNotes = adminNotesRaw.slice(0, 5000);
  payload.isDefault = Boolean(form?.isDefault);

  if (provider === "stripe") {
    payload.apiKey = cleanInput(form?.apiKey);
    payload.secretKey = cleanInput(form?.secretKey);
    const webhookSigningSecret = cleanInput(form?.webhookSigningSecret);
    if (webhookSigningSecret) payload.webhookSigningSecret = webhookSigningSecret;
    return payload;
  }

  if (provider === "paypal") {
    payload.clientId = cleanInput(form?.clientId);
    payload.clientSecret = cleanInput(form?.clientSecret);
    const webhookId = cleanInput(form?.webhookId);
    if (webhookId) payload.webhookId = webhookId;
    return payload;
  }

  return payload;
}

const GatewayCardFormModal = ({
  open,
  onClose,
  onSave,
  busy,
  editing,
  allConfigs = [],
  initialProvider = "stripe",
}) => {
  const existingConfig = editing?.config;
  const isEdit = Boolean(existingConfig && getConfigId(existingConfig));
  const hasSavedWebhookSecret = Boolean(
    existingConfig?.masked?.webhookSigningSecretLast4 ||
    existingConfig?.webhookSigningSecretLast4
  );
  const providerLocked = isEdit;
  const lockedProvider = editing?.provider || initialProvider;

  const [tracker, setTracker] = useState({
    lastOpen: false,
    lastProvider: lockedProvider,
    lastCfgId: getConfigId(existingConfig),
    selectedProvider: lockedProvider,
    form: getInitialForm(lockedProvider, existingConfig || {}),
    errors: {},
    step: 0,
  });

  const selectedProvider = providerLocked ? lockedProvider : tracker.selectedProvider;
  const provider = selectedProvider;

  const shouldReset =
    open !== tracker.lastOpen ||
    lockedProvider !== tracker.lastProvider ||
    getConfigId(existingConfig) !== tracker.lastCfgId;

  if (shouldReset) {
    setTracker({
      lastOpen: open,
      lastProvider: lockedProvider,
      lastCfgId: getConfigId(existingConfig),
      selectedProvider: lockedProvider,
      form: getInitialForm(lockedProvider, existingConfig || {}),
      errors: {},
      step: 0,
    });
  }

  const form = tracker.form;
  const errors = tracker.errors;
  const step = tracker.step;
  const scrollRef = useRef(null);

  function setForm(update) {
    setTracker((p) => ({
      ...p,
      form: typeof update === "function" ? update(p.form) : { ...(p.form || {}), ...update },
    }));
  }
  function setErrors(update) {
    setTracker((p) => ({
      ...p,
      errors: typeof update === "function" ? update(p.errors) : update,
    }));
  }
  function setStep(v) {
    setTracker((p) => ({ ...p, step: typeof v === "function" ? v(p.step) : v }));
  }
  function switchProvider(nextProvider) {
    if (providerLocked) return;
    const p = String(nextProvider || "").toLowerCase();
    if (!PROVIDERS.includes(p)) return;
    setTracker((prev) => ({
      ...prev,
      selectedProvider: p,
      form: getInitialForm(p, {}),
      errors: {},
    }));
  }

  const sameProviderConfigs = useMemo(() => {
    const thisId = getConfigId(existingConfig);
    return allConfigs.filter(
      (c) => String(c?.provider || "").toLowerCase() === String(provider).toLowerCase() &&
        getConfigId(c) !== thisId
    );
  }, [allConfigs, provider, existingConfig]);

  const envValue = String(form?.environment || "LIVE").toUpperCase();
  let effectiveEnv = envValue.toLowerCase();
  if (effectiveEnv !== "live" && effectiveEnv !== "test") effectiveEnv = "test";

  function validate(scope) {
    const e = {};
    if (scope === "basics" || scope === "all") {
      const name = String(form?.name || "").trim();
      if (!name) e.name = "Card name is required.";
      if (name && sameProviderConfigs.some((c) => String(c?.name || c?.label || "").trim().toLowerCase() === name.toLowerCase())) {
        e.name = `"${name}" is already used by another ${getProviderLabel(provider)} card. Choose a different name.`;
      }
      if (effectiveEnv === "live" && !String(form?.merchantCountry || "").trim()) {
        e.merchantCountry = "Business country is required for Live mode.";
      }
      if (Array.isArray(form?.regionTags) && form.regionTags.length > 20) {
        e.regionTags = "Maximum 20 region tags allowed.";
      }
      if (form && typeof form.scaThresholdsByCurrency === "object" && form.scaThresholdsByCurrency !== null) {
        Object.entries(form.scaThresholdsByCurrency).forEach(([k, v]) => {
          const code = String(k || "").toUpperCase().trim();
          if (!/^[A-Z]{3}$/.test(code)) return;
          const n = Number(v);
          if (v !== "" && v != null && !Number.isNaN(n) && n < 0) {
            e[`sca_${code}`] = `${code} threshold cannot be negative.`;
          }
        });
      }
    }
    if (scope === "secrets" || scope === "all") {
      if (provider === "stripe" && !isEdit) {
        if (!cleanInput(form?.apiKey)) e.apiKey = "Publishable key is required.";
        if (!cleanInput(form?.secretKey)) e.secretKey = "Secret key is required.";
      }
      if (provider === "stripe") {
        const wss = cleanInput(form?.webhookSigningSecret);
        if (!wss) {
          if (!isEdit || !hasSavedWebhookSecret) {
            e.webhookSigningSecret = "Webhook signing secret is required.";
          }
        } else if (!wss.startsWith("whsec_")) {
          e.webhookSigningSecret = 'Signing secret must start with "whsec_".';
        }
      }
      if (provider === "paypal" && !isEdit) {
        if (!cleanInput(form?.clientId)) e.clientId = "Client ID is required.";
        if (!cleanInput(form?.clientSecret)) e.clientSecret = "Client secret is required.";
      }
      if (provider === "paypal") {
        const webhookId = cleanInput(form?.webhookId);
        if (!webhookId) {
          e.webhookId = "PayPal Webhook ID is required. Found in PayPal Developer Dashboard → Webhooks → Webhook ID column.";
        } else if (webhookId.length > 100) {
          e.webhookId = "Webhook ID is too long (max 100 characters).";
        }
      }
    }
    setErrors(e);
    return e;
  }

  function nextStep() {
    const scopes = ["basics", "secrets"];
    if (step < STEPS.length - 1) {
      const nextErrors = validate(scopes[step]);
      if (Object.keys(nextErrors).length > 0) {
        scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setStep((s) => s + 1);
    }
  }

  function prevStep() {
    setStep((s) => Math.max(0, s - 1));
  }

  async function handleSave() {
    const nextErrors = validate("all");
    const hasBlocking = Object.keys(nextErrors).some((k) => k !== "feeBps");
    if (hasBlocking) {
      const firstErrorStep = stepForErrors(nextErrors);
      if (firstErrorStep != null) setStep(firstErrorStep);
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const payload = buildConfigurationPayload(provider, form);
    try {
      await onSave?.(provider, payload, { isEdit, config: existingConfig });
    } catch {
      /* PaymentTab shows the error; keep the dialog open. */
    }
  }

  const providerLabel = getProviderLabel(provider);
  const title = `${isEdit ? "Edit" : "Add"} ${providerLabel} card`;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="grid max-h-[calc(100vh-32px)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="gap-2 border-b px-5 py-4 pr-12">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update this card's details." : "Fill these in order. Only 3 short steps."}
          </DialogDescription>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
            {STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center gap-2">
                <div
                  className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                    i < step
                      ? "bg-emerald-500 text-white"
                      : i === step
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground"
                  }`}
                  title={`${s.label} — ${s.desc}`}
                >
                  {i < step ? "✓" : i + 1}
                </div>
                <span className={`text-xs font-semibold ${i === step ? "text-foreground" : "text-muted-foreground"}`}>
                  {s.label}
                </span>
                {i < STEPS.length - 1 ? (
                  <div className={`h-0.5 w-5 rounded-full ${i < step ? "bg-emerald-500" : "bg-border"}`} />
                ) : null}
              </div>
            ))}
          </div>
        </DialogHeader>

        <div ref={scrollRef} className="min-h-0 overflow-y-auto bg-muted/30 px-4 py-4">
          {isEdit && step === 1 ? (
            <Alert className="mb-4 border-amber-200 bg-amber-50 text-amber-800">
              <AlertTriangle />
              <AlertDescription className="text-amber-800">
                Saved keys are hidden. Leave key fields empty to keep the current keys.
              </AlertDescription>
            </Alert>
          ) : null}

          {step === 0 ? (
            <GatewayBasicsStep
              provider={provider}
              providerLocked={providerLocked}
              switchProvider={switchProvider}
              form={form}
              setForm={setForm}
              errors={errors}
              envValue={envValue}
              effectiveEnv={effectiveEnv}
            />
          ) : null}

          {step === 1 ? (
            <GatewaySecretsStep
              provider={provider}
              form={form}
              setForm={setForm}
              errors={errors}
              isEdit={isEdit}
              hasSavedWebhookSecret={hasSavedWebhookSecret}
            />
          ) : null}

          {step === 2 ? (
            <GatewayReviewStep
              provider={provider}
              form={form}
              effectiveEnv={effectiveEnv}
              isEdit={isEdit}
              hasSavedWebhookSecret={hasSavedWebhookSecret}
            />
          ) : null}
        </div>

        <DialogFooter className="mx-0! mb-0! rounded-none">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={prevStep} disabled={busy}>
              Back
            </Button>
          ) : null}
          {step === STEPS.length - 1 ? (
            <Button type="button" onClick={handleSave} disabled={busy}>
              {busy ? "Saving…" : isEdit ? "Save changes" : "Save card"}
            </Button>
          ) : (
            <Button type="button" onClick={nextStep} disabled={busy}>
              Continue
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default GatewayCardFormModal;
