"use client";

import { useEffect, useRef, useState } from "react";
import { getAdminFormGoalsDates, getAdminSettingsExchangeRates, getAdminSettingsPayment, updateAdminFormGoalsDates } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { useFormEditorGuard } from "./FormEditorGuardProvider";
import { useWizardFormStatus } from "./WizardFormStatus";
import useStepAutosave from "../hooks/useStepAutosave";
import FieldError from "./FieldError";
import StepErrorSummary from "./StepErrorSummary";
import WizardFooterNav from "./WizardFooterNav";
import SuggestedAmountsEditor from "./goalsDates/SuggestedAmountsEditor";
import CustomNotesEditor from "./goalsDates/CustomNotesEditor";
import RecurringPresetsEditor from "./goalsDates/RecurringPresetsEditor";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import { getSupportedCurrencyOptionsForCodes, normalizeSupportedCurrencyCodes, SUPPORTED_FORM_CURRENCY_OPTIONS } from "@/utils/currencies";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SettingsGroup, SettingsRow, SettingsRows } from "./builder/SettingsBlocks";

function normalizeGoalsDatesResponse(res) {
  return res?.data?.data || res?.data?.item || res?.data?.goalsDates || res?.data || {};
}

function normalizePaymentSettingsResponse(res) {
  return res?.data?.data || res?.data || {};
}

function normalizeExchangeRatesResponse(res) {
  return Array.isArray(res?.data?.exchangeRates) ? res.data.exchangeRates : [];
}

function buildCurrencyOptionsFromRates(rates) {
  const codes = normalizeSupportedCurrencyCodes(["USD", ...(Array.isArray(rates) ? rates : []).map((item) => item?.currency)]);
  return getSupportedCurrencyOptionsForCodes(codes);
}

function toCurrencyCodeList(value) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (typeof item === "string") return item.split(",");
      if (item && typeof item === "object") {
        const code = item.code ?? item.currency ?? item.value;
        return code ? [code] : [];
      }
      return [];
    });
  }
  if (typeof value === "string") return value.split(",");
  if (value && typeof value === "object") {
    const code = value.code ?? value.currency ?? value.value;
    return code ? [code] : [];
  }
  return [];
}

function normalizeSelectedCurrencies(value, availableCodes = []) {
  const raw = value?.currencies !== undefined ? toCurrencyCodeList(value.currencies) : value?.currency ? toCurrencyCodeList(value.currency) : toCurrencyCodeList(value);
  const normalized = normalizeSupportedCurrencyCodes(raw);
  if (!availableCodes.length) return normalized.length ? normalized : ["USD"];
  const filtered = normalized.filter((code) => availableCodes.includes(code));
  if (filtered.length) return filtered;
  if (availableCodes.includes("USD")) return ["USD"];
  return availableCodes[0] ? [availableCodes[0]] : ["USD"];
}

function toDateInputValue(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  const t = Date.parse(s);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  const yyyy = String(d.getUTCFullYear());
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseNumberOrEmpty(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const n = Number(raw);
  if (!Number.isFinite(n)) return "";
  return String(n);
}

function enforceSingleDefaultSuggested(items) {
  const list = Array.isArray(items) ? items.map((x) => ({ ...(x || {}) })) : [];
  let found = false;
  for (let i = 0; i < list.length; i++) {
    const isDefault = Boolean(list[i]?.isDefault);
    if (!isDefault) continue;
    if (!found) {
      found = true;
      list[i].isDefault = true;
    } else {
      list[i].isDefault = false;
    }
  }
  if (list.length && !found) {
    list[0].isDefault = true;
  }
  return list;
}

function normalizeSuggestedAmountsState(value) {
  if (Array.isArray(value)) {
    const list = value
      .map((it) => ({
        id: it?.id,
        value: it?.value === null || it?.value === undefined ? "" : String(it.value),
        description: String(it?.description ?? ""),
        isDefault: Boolean(it?.isDefault),
      }))
      .filter((it) => String(it.value).trim() || String(it.description).trim());
    return enforceSingleDefaultSuggested(list);
  }
  if (typeof value === "string" && value.trim()) {
    const list = value
      .split(",")
      .map((s) => String(s).trim())
      .filter(Boolean)
      .map((v) => ({ value: v, description: "", isDefault: false }));
    return enforceSingleDefaultSuggested(list);
  }
  return [];
}

// Keeps at most ONE default but, unlike suggested amounts, never invents one when none is
// set — a form with no default deliberately leaves the donor on "Custom".
function enforceSingleDefaultPreset(items) {
  const list = Array.isArray(items) ? items : [];
  let found = false;
  return list.map((p) => {
    if (p?.isDefault && !found) {
      found = true;
      return p;
    }
    return p?.isDefault ? { ...p, isDefault: false } : p;
  });
}

function inferRecurringPresetQuickType(preset) {
  const name = String(preset?.name || "").trim();
  const frequency = String(preset?.scheduleConfig?.frequency || "").trim();
  // Quick presets keep their generated names and a concrete frequency. Anything else is treated
  // as a custom preset so its schedule controls stay editable.
  if (
    ["daily", "weekly", "monthly", "yearly"].includes(frequency) &&
    (name === "Daily" || name === "Annually" || /^Weekly – /.test(name) || /^Monthly – /.test(name))
  ) {
    return frequency;
  }
  return "";
}

function inferRecurringPresetUiMode(preset) {
  if (preset?.uiMode === "quick" || preset?.uiMode === "custom") return preset.uiMode;
  return inferRecurringPresetQuickType(preset) ? "quick" : "custom";
}

function normalizeRecurringPresetsState(value, existing = []) {
  if (!Array.isArray(value)) return [];
  const priorList = Array.isArray(existing) ? existing : [];
  const list = value.map((p, idx) => {
    const prior =
      priorList.find((item) => p?.id && item?.id && String(item.id) === String(p.id)) ||
      priorList[idx];
    return {
      id: p?.id,
      name: String(p?.name ?? ""),
      enabled: p?.enabled === undefined ? true : Boolean(p.enabled),
      sortOrder: p?.sortOrder === null || p?.sortOrder === undefined ? "" : String(p.sortOrder),
      isDefault: Boolean(p?.isDefault),
      allowMissedMakeUp: Boolean(p?.allowMissedMakeUp),
      scheduleType: String(p?.scheduleType || "date_range"),
      scheduleConfig: p?.scheduleConfig && typeof p.scheduleConfig === "object" ? p.scheduleConfig : {},
      uiMode: prior?.uiMode || inferRecurringPresetUiMode(p),
      quickType: prior?.quickType || inferRecurringPresetQuickType(p),
    };
  });
  return enforceSingleDefaultPreset(list);
}

function normalizeCustomNotesState(value) {
  if (!Array.isArray(value)) return [];
  return value.map((n) => ({
    id: n?.id,
    type: String(n?.type || "input"),
    key: String(n?.key ?? ""),
    label: String(n?.label ?? ""),
    required: Boolean(n?.required),
    helpText: String(n?.helpText ?? ""),
    placeholder: String(n?.placeholder ?? ""),
    defaultValue: n?.defaultValue,
    options: Array.isArray(n?.options)
      ? n.options.map((o) => ({ id: o?.id, label: String(o?.label ?? ""), value: String(o?.value ?? "") }))
      : [],
  }));
}

function getPaymentProviderLabel(provider) {
  const p = String(provider || "").toLowerCase();
  if (p === "bank_transfer") return "Bank Transfer";
  if (p === "paypal") return "PayPal";
  if (p === "stripe") return "Stripe";
  return p ? p[0].toUpperCase() + p.slice(1) : "Provider";
}

function normalizePaymentMethodsState(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((m) => ({
      provider: String(m?.provider || "").toLowerCase(),
      configurationId: String(m?.configurationId || "").trim(),
      name: String(m?.name || "").trim(),
    }))
    .filter((m) => (m.provider === "stripe" || m.provider === "paypal" || m.provider === "bank_transfer") && m.configurationId);
}

function buildEnabledPaymentMethodOptions(paymentSettings) {
  const gateways = Array.isArray(paymentSettings?.gateways)
    ? paymentSettings.gateways
    : paymentSettings?.gateways && typeof paymentSettings.gateways === "object"
      ? Object.values(paymentSettings.gateways)
      : [];

  const out = [];
  gateways.forEach((gateway) => {
    const provider = String(gateway?.provider || "").toLowerCase();
    if (!(provider === "stripe" || provider === "paypal" || provider === "bank_transfer")) return;
    const activeId = String(gateway?.activeConfigurationId || "").trim();
    const providerEnabled = Boolean(gateway?.enabled);
    const configs = Array.isArray(gateway?.configurations) ? gateway.configurations : [];
    configs.forEach((cfg) => {
      const configurationId = String(cfg?.configurationId || cfg?.id || "").trim();
      if (!configurationId) return;
      const enabled =
        typeof cfg?.enabled === "boolean"
          ? cfg.enabled
          : Boolean(providerEnabled && activeId && configurationId === activeId);
      if (!enabled) return;
      const name = String(cfg?.name || "").trim();
      out.push({ provider, configurationId, name });
    });
  });

  const seen = new Set();
  return out.filter((m) => {
    const key = `${m.provider}:${m.configurationId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function filterPaymentMethodsToOptions(selected, options) {
  const normalized = normalizePaymentMethodsState(selected);
  const map = new Map((Array.isArray(options) ? options : []).map((o) => [`${o.provider}:${o.configurationId}`, o]));
  return normalized
    .map((m) => map.get(`${m.provider}:${m.configurationId}`) || null)
    .filter(Boolean);
}

function toIsoDateString(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(`${s}T00:00:00.000Z`).toISOString();
  const t = Date.parse(s);
  if (Number.isNaN(t)) return "";
  return new Date(t).toISOString();
}

/*
  The visual builder mounts the gift step's "amounts" and "recurring" panels together, and each
  panel keeps its own copy of this step. Saving the full payload from both means the panel that
  saves last overwrites the other panel's fields with its stale copy. So each section sends only
  the fields it owns; "all" (the standalone step and the details tab) still sends everything.
*/
const SECTION_PAYLOAD_KEYS = {
  gift: ["currency", "currencies", "minimumDonation", "maximumDonation", "allowOneTimeDonations", "suggestedAmounts", "enableTipping"],
  recurring: ["allowRecurringDonations", "allowRecurringSplit", "allowFlexibleRecurringSchedule", "allowCustomRecurringSchedule", "recurringPresets"],
  details: ["allowAnonymousDonations", "showGlobalNote"],
  notes: ["customNotes"],
  payment: ["paymentMethods", "showOneTimeUpsell"],
};

function scopeGoalsDatesPayload(payload, section) {
  const keys = SECTION_PAYLOAD_KEYS[section];
  if (!keys) return payload;
  return Object.fromEntries(Object.entries(payload).filter(([key]) => keys.includes(key)));
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 md:space-y-6">
      <Card className=" gap-4 p-4 md:p-5">
        <Skeleton className="h-6 w-1/3" />
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      </Card>

      <Card className=" gap-4 p-4 md:p-5">
        <Skeleton className="h-5 w-1/4" />
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg md:col-span-2" />
        </div>
        <div className="mt-4 space-y-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </Card>
    </div>
  );
}

const WizardStepGoalsDates = ({ campaignId, formId, onExit, onSaved, backDisabled = false, mode = "all", section = "all", hideFooter = false }) => {
  const showGift = section === "all" || section === "gift";
  const showDetails = section === "all" || section === "details";
  const showNotes = section === "all" || section === "notes";
  const showPayment = section === "payment";
  const showRecurring = section === "all" || section === "recurring";
  const toast = useToast();
  const guard = useFormEditorGuard();
  const validateNextRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const wizardFormStatus = useWizardFormStatus();
  const isPublished = wizardFormStatus === "published" || wizardFormStatus === "archived";
  const [topError, setTopError] = useState("");
  const [showValidation, setShowValidation] = useState(false);
  const [requirePresetOnDisplay, setRequirePresetOnDisplay] = useState(false);

  const [currencies, setCurrencies] = useState(["USD"]);
  const [currencyOptions, setCurrencyOptions] = useState(SUPPORTED_FORM_CURRENCY_OPTIONS);
  const [goalAmount, setGoalAmount] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");

  const [minimumDonation, setMinimumDonation] = useState("");
  const [maximumDonation, setMaximumDonation] = useState("");
  const [suggestedAmounts, setSuggestedAmounts] = useState([]);
  const [customNotes, setCustomNotes] = useState([]);

  const [allowOneTimeDonations, setAllowOneTimeDonations] = useState(true);
  const [allowRecurringDonations, setAllowRecurringDonations] = useState(false);
  const [allowRecurringSplit, setAllowRecurringSplit] = useState(true);
  const [allowFlexibleRecurringSchedule, setAllowFlexibleRecurringSchedule] = useState(true);
  const [allowCustomRecurringSchedule, setAllowCustomRecurringSchedule] = useState(true);
  const [recurringPresets, setRecurringPresets] = useState([]);
  const [enableTipping, setEnableTipping] = useState(false);
  const [allowAnonymousDonations, setAllowAnonymousDonations] = useState(false);
  const [showGlobalNote, setShowGlobalNote] = useState(false);
  const [showOneTimeUpsell, setShowOneTimeUpsell] = useState(true);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentMethodOptions, setPaymentMethodOptions] = useState([]);

  // Autosave once the step has loaded (the draft must already exist).
  useStepAutosave({
    formId,
    deps: [
      currencies,
      goalAmount,
      startAt,
      endAt,
      minimumDonation,
      maximumDonation,
      suggestedAmounts,
      customNotes,
      recurringPresets,
      allowOneTimeDonations,
      allowRecurringDonations,
      allowRecurringSplit,
      allowFlexibleRecurringSchedule,
      allowCustomRecurringSchedule,
      enableTipping,
      allowAnonymousDonations,
      showGlobalNote,
      paymentMethods,
      showOneTimeUpsell,
    ],
    regions: [
      ["amount"],
      ["amount"],
      [],
      ["recurring"],
      ["amount"],
      ["amount"],
      ["amount"],
      ["notes"],
      ["recurring"],
      ["amount", "recurring"],
      ["amount", "recurring"],
      ["recurring"],
      ["recurring"],
      ["recurring"],
      ["tipping"],
      ["anonymous"],
      ["notes"],
      ["payment"],
      ["payment"],
    ],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  useEffect(() => {
    if (!formId) {
      setLoading(false);
      return;
    }

    let alive = true;
    setLoading(true);
    setTopError("");
    (async () => {
      try {
        const [res, exchangeRatesRes, paymentRes] = await Promise.all([
          getAdminFormGoalsDates(formId),
          getAdminSettingsExchangeRates(),
          getAdminSettingsPayment(),
        ]);
        if (!alive) return;
        const d = normalizeGoalsDatesResponse(res);
        const exchangeRates = normalizeExchangeRatesResponse(exchangeRatesRes);
        const nextCurrencyOptions = buildCurrencyOptionsFromRates(exchangeRates);
        const availableCurrencyCodes = nextCurrencyOptions.map((item) => item.code);
        const paymentSettings = normalizePaymentSettingsResponse(paymentRes);
        const enabledMethods = buildEnabledPaymentMethodOptions(paymentSettings);

        setCurrencyOptions(nextCurrencyOptions);
        setCurrencies(normalizeSelectedCurrencies(d, availableCurrencyCodes));
        setGoalAmount(parseNumberOrEmpty(d?.goalAmount));
        setStartAt(toDateInputValue(d?.startAt));
        setEndAt(toDateInputValue(d?.endAt));

        setMinimumDonation(parseNumberOrEmpty(d?.minimumDonation));
        setMaximumDonation(parseNumberOrEmpty(d?.maximumDonation));
        setSuggestedAmounts(normalizeSuggestedAmountsState(d?.suggestedAmounts));
        setCustomNotes(normalizeCustomNotesState(d?.customNotes));

        setAllowOneTimeDonations(d?.allowOneTimeDonations === undefined ? true : Boolean(d?.allowOneTimeDonations));
        setAllowRecurringDonations(Boolean(d?.allowRecurringDonations));
        setAllowRecurringSplit(d?.allowRecurringSplit === undefined ? true : Boolean(d?.allowRecurringSplit));
        setAllowFlexibleRecurringSchedule(d?.allowFlexibleRecurringSchedule === undefined ? true : Boolean(d?.allowFlexibleRecurringSchedule));
        setAllowCustomRecurringSchedule(d?.allowCustomRecurringSchedule === undefined ? true : Boolean(d?.allowCustomRecurringSchedule));
        setRecurringPresets(normalizeRecurringPresetsState(d?.recurringPresets));
        setEnableTipping(Boolean(d?.enableTipping));
        setAllowAnonymousDonations(Boolean(d?.allowAnonymousDonations));
        setShowGlobalNote(Boolean(d?.showGlobalNote));
        setShowOneTimeUpsell(d?.showOneTimeUpsell === undefined ? true : Boolean(d?.showOneTimeUpsell));
        setPaymentMethodOptions(enabledMethods);
        setPaymentMethods(filterPaymentMethodsToOptions(d?.paymentMethods, enabledMethods));
      } catch (e) {
        if (!alive) return;
        setTopError(getFormErrorMessage(e, "We couldn’t load this step. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  function validate({ requireEnabledPreset = false } = {}) {
    const errors = {};
    const suggErrors = [];
    const presetsErrors = [];
    const availableCurrencyCodes = currencyOptions.map((item) => item.code);
    const nextCurrencies = normalizeSelectedCurrencies(currencies, availableCurrencyCodes);
    const nextCurrency = nextCurrencies[0] || "";
    const nextStartAt = String(startAt || "").trim();
    const nextEndAt = String(endAt || "").trim();
    const campaignStartMs = nextStartAt && !Number.isNaN(Date.parse(nextStartAt)) ? Date.parse(nextStartAt) : null;
    const campaignEndMs = nextEndAt && !Number.isNaN(Date.parse(nextEndAt)) ? Date.parse(nextEndAt) : null;

    const goal = String(goalAmount ?? "").trim();
    const min = String(minimumDonation ?? "").trim();
    const max = String(maximumDonation ?? "").trim();

    if (!nextCurrencies.length) errors.currencies = "Choose at least one currency.";

    if (!nextStartAt) errors.startAt = "Choose a start date.";
    else if (Number.isNaN(Date.parse(nextStartAt))) errors.startAt = "Enter a valid date.";

    if (nextEndAt) {
      if (Number.isNaN(Date.parse(nextEndAt))) errors.endAt = "Enter a valid date.";
      else if (!errors.startAt) {
        const s = new Date(Date.parse(nextStartAt));
        const e = new Date(Date.parse(nextEndAt));
        if (!(s.getTime() < e.getTime())) errors.endAt = "End date must be after the start date.";
      }
    }

    function validatePositiveNumber(fieldKey, raw) {
      if (!raw) return null;
      const n = Number(raw);
      if (!Number.isFinite(n)) {
        errors[fieldKey] = "Enter a number.";
        return null;
      }
      if (!(n > 0)) {
        errors[fieldKey] = "Enter a number greater than 0.";
        return null;
      }
      return n;
    }

    const goalN = validatePositiveNumber("goalAmount", goal);
    if (!min) errors.minimumDonation = "Enter a minimum donation.";
    const minN = validatePositiveNumber("minimumDonation", min);
    const maxN = validatePositiveNumber("maximumDonation", max);

    if (minN !== null && maxN !== null && minN > maxN) {
      errors.maximumDonation = "Maximum donation must be greater than or equal to the minimum.";
    }

    const normalizedSuggested = [];
    const oneTimeEnabled = Boolean(allowOneTimeDonations);
    const recurringEnabled = Boolean(allowRecurringDonations);
    if (!oneTimeEnabled && !recurringEnabled) {
      const msg = "Turn on one-time or recurring donations.";
      errors.allowOneTimeDonations = msg;
      errors.allowRecurringDonations = msg;
    }

    if (oneTimeEnabled) {
      const suggestedItems = Array.isArray(suggestedAmounts) ? suggestedAmounts : [];
      const seenValues = new Set();
      let defaultAssigned = false;
      suggestedItems.forEach((it, idx) => {
        const row = it || {};
        const rawValue = String(row.value ?? "").trim();
        const desc = String(row.description ?? "").trim();
        const rowErr = {};
        const hasAny = Boolean(rawValue) || Boolean(desc);
        if (!hasAny) {
          suggErrors[idx] = {};
          return;
        }
        const n = Number(rawValue);
        if (!rawValue) rowErr.value = "Enter an amount.";
        else if (!Number.isFinite(n)) rowErr.value = "Enter a number.";
        else if (!(n > 0)) rowErr.value = "Enter a number greater than 0.";

        const key = Number.isFinite(n) ? String(n) : rawValue;
        if (!rowErr.value) {
          if (seenValues.has(key)) rowErr.value = "This amount is already used.";
          else seenValues.add(key);
        }

        suggErrors[idx] = rowErr;
        if (Object.keys(rowErr).length) return;
        const wantsDefault = Boolean(row.isDefault) && !defaultAssigned;
        if (wantsDefault) defaultAssigned = true;
        normalizedSuggested.push({
          ...(row.id ? { id: row.id } : {}),
          value: n,
          description: desc,
          ...(wantsDefault ? { isDefault: true } : {}),
        });
      });

      if (normalizedSuggested.length && !defaultAssigned) {
        normalizedSuggested[0] = { ...(normalizedSuggested[0] || {}), isDefault: true };
        defaultAssigned = true;
      }

      if (suggErrors.some((e) => e && Object.keys(e).length)) {
        errors.suggestedAmounts = "Check the suggested amounts below.";
      } else if (!normalizedSuggested.length) {
        errors.suggestedAmounts = "Add at least one suggested amount.";
      }
    }

    const presets = Array.isArray(recurringPresets) ? recurringPresets : [];
    const normalizedPresets = [];
    if (recurringEnabled) {
      presets.forEach((p, idx) => {
        const preset = p || {};
        const perr = {};
        const name = String(preset.name ?? "").trim();
        const enabled = preset.enabled === undefined ? true : Boolean(preset.enabled);
        const scheduleType = String(preset.scheduleType || "").trim();
        const sortOrderRaw = String(preset.sortOrder ?? "").trim();
        const sortOrderNum = sortOrderRaw ? Number(sortOrderRaw) : (idx + 1) * 10;
        if (!name) perr.name = "Enter a preset name.";
        if (sortOrderRaw && !Number.isFinite(sortOrderNum)) perr.sortOrder = "Enter a number.";
        if (scheduleType !== "date_range" && scheduleType !== "specific_dates") perr.scheduleType = "Choose a valid schedule type.";

        const cfg = preset.scheduleConfig && typeof preset.scheduleConfig === "object" ? preset.scheduleConfig : {};
        const cfgErrors = {};
        let cfgOut = {};

        if (scheduleType === "date_range") {
          const startDate = String(cfg.startDate || "").trim();
          const endDate = String(cfg.endDate || "").trim();
          const frequency = String(cfg.frequency || "").trim();
          const intervalRaw = cfg.intervalValue === null || cfg.intervalValue === undefined ? "" : String(cfg.intervalValue).trim();
          const daysRaw = Array.isArray(cfg.daysOfWeek) ? cfg.daysOfWeek : [];
          const daysOfWeek = Array.from(new Set(daysRaw.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort((a, b) => a - b);

          if (enabled && !startDate) cfgErrors.startDate = "Choose a start date.";
          if (enabled && startDate && endDate) {
            const sT = Date.parse(startDate);
            const eT = Date.parse(endDate);
            if (Number.isNaN(sT)) cfgErrors.startDate = "Enter a valid date.";
            if (Number.isNaN(eT)) cfgErrors.endDate = "Enter a valid date.";
            if (!cfgErrors.startDate && !cfgErrors.endDate && !(sT < eT)) cfgErrors.endDate = "End date must be after the start date.";
          } else if (enabled && endDate && Number.isNaN(Date.parse(endDate))) {
            cfgErrors.endDate = "Enter a valid date.";
          }

          if (enabled && startDate && !cfgErrors.startDate) {
            const sT = Date.parse(startDate);
            if (!Number.isNaN(sT)) {
              if (campaignStartMs !== null && sT < campaignStartMs) cfgErrors.startDate = "Choose a date on or after the campaign start.";
              else if (campaignEndMs !== null && sT > campaignEndMs) cfgErrors.startDate = "Choose a date on or before the campaign end.";
            }
          }
          if (enabled && endDate && !cfgErrors.endDate) {
            const eT = Date.parse(endDate);
            if (!Number.isNaN(eT)) {
              if (campaignStartMs !== null && eT < campaignStartMs) cfgErrors.endDate = "Choose a date on or after the campaign start.";
              else if (campaignEndMs !== null && eT > campaignEndMs) cfgErrors.endDate = "Choose a date on or before the campaign end.";
            }
          }
          if (enabled && !frequency) cfgErrors.frequency = "Choose a frequency.";
          const freqOk = frequency === "daily" || frequency === "weekly" || frequency === "monthly" || frequency === "yearly" || frequency === "custom";
          if (frequency && !freqOk) cfgErrors.frequency = "Choose a valid frequency.";
          if (enabled && frequency === "weekly" && !daysOfWeek.length) cfgErrors.daysOfWeek = "Choose at least one weekday.";

          let intervalValue = undefined;
          if (frequency === "custom") {
            const n = Number(intervalRaw);
            if (!intervalRaw) cfgErrors.intervalValue = "Enter the interval.";
            else if (!Number.isFinite(n) || !Number.isInteger(n)) cfgErrors.intervalValue = "Enter a whole number.";
            else if (n < 2) cfgErrors.intervalValue = "Use 2 or more.";
            else intervalValue = n;
          } else if (intervalRaw) {
            const n = Number(intervalRaw);
            if (!Number.isFinite(n) || !Number.isInteger(n)) cfgErrors.intervalValue = "Enter a whole number.";
            else if (n < 2) cfgErrors.intervalValue = "Use 2 or more.";
            else intervalValue = n;
          }

          const startIso = toIsoDateString(startDate);
          const endIso = toIsoDateString(endDate);
          if (enabled && startDate && !startIso) cfgErrors.startDate = "Enter a valid date.";
          if (enabled && endDate && !endIso) cfgErrors.endDate = "Enter a valid date.";

          cfgOut = {
            startDate: startIso || startDate,
            ...(endIso ? { endDate: endIso } : {}),
            frequency: frequency === "custom" ? "daily" : frequency,
            ...(intervalValue !== undefined ? { intervalValue } : {}),
            ...(frequency === "weekly" && daysOfWeek.length ? { daysOfWeek } : {}),
          };
        }

        if (scheduleType === "specific_dates") {
          const dates = Array.isArray(cfg.dates) ? cfg.dates : [];
          const normalizedDates = dates
            .map((d) => String(d || "").trim())
            .filter(Boolean)
            .map((d) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date(`${d}T00:00:00.000Z`).toISOString();
              const t = Date.parse(d);
              return Number.isNaN(t) ? "" : new Date(t).toISOString();
            })
            .filter(Boolean);
          const unique = Array.from(new Set(normalizedDates));
          if (enabled && unique.length === 0) cfgErrors.dates = "Add at least one date.";
          else if (enabled) {
            const outOfRange = unique.some((d) => {
              const t = Date.parse(d);
              if (Number.isNaN(t)) return false;
              return (campaignStartMs !== null && t < campaignStartMs) || (campaignEndMs !== null && t > campaignEndMs);
            });
            if (outOfRange) cfgErrors.dates = "All dates must be inside the campaign dates.";
          }
          cfgOut = { dates: unique };
        }

        if (Object.keys(cfgErrors).length) perr.scheduleConfig = cfgErrors;
        presetsErrors[idx] = perr;

        if (Object.keys(perr).length) return;
        normalizedPresets.push({
          ...(preset.id ? { id: preset.id } : {}),
          name,
          enabled,
          isDefault: Boolean(preset.isDefault),
          allowMissedMakeUp: Boolean(preset.allowMissedMakeUp),
          sortOrder: Number.isFinite(sortOrderNum) ? sortOrderNum : (idx + 1) * 10,
          scheduleType,
          scheduleConfig: cfgOut,
          ...(preset.uiMode ? { uiMode: preset.uiMode } : {}),
          ...(preset.quickType ? { quickType: preset.quickType } : {}),
        });
      });

      if (presetsErrors.some((e) => e && Object.keys(e).length)) {
        errors.recurringPresets = "Check the recurring presets below.";
      } else if (requireEnabledPreset && !normalizedPresets.some((p) => p.enabled !== false)) {
        errors.recurringPresets = "Turn on at least one recurring preset, or turn off monthly donations.";
      }
    }

    const notes = Array.isArray(customNotes) ? customNotes : [];
    const normalizedNotes = [];
    const notesErrors = [];
    notes.forEach((raw, idx) => {
      const n = raw || {};
      const type = String(n.type || "").trim();
      const key = String(n.key || "").trim();
      const label = String(n.label || "").trim();
      const required = Boolean(n.required);
      const helpText = String(n.helpText || "").trim();
      const placeholder = String(n.placeholder || "").trim();
      const defaultValue = n.defaultValue;
      const rowErr = {};

      const hasAny = Boolean(type) || Boolean(key) || Boolean(label) || Boolean(helpText) || Boolean(placeholder) || defaultValue !== undefined;
      const allowedTypes = new Set(["input", "textarea", "select", "radio", "checkbox"]);
      if (!hasAny) {
        notesErrors[idx] = {};
        return;
      }

      if (!allowedTypes.has(type)) rowErr.type = "Choose a valid answer type.";
      if (!label) rowErr.label = "Enter a field label.";

      const out = {
        ...(n.id ? { id: n.id } : {}),
        type,
        // Existing keys are preserved; new notes leave it blank for the server to derive from the label.
        ...(key ? { key } : {}),
        label,
        ...(required ? { required: true } : {}),
        ...(helpText ? { helpText } : {}),
      };

      if (type === "input" || type === "textarea") {
        if (placeholder) out.placeholder = placeholder;
        if (typeof defaultValue === "string" && String(defaultValue).trim()) out.defaultValue = String(defaultValue);
      }

      if (type === "checkbox") {
        if (typeof defaultValue === "boolean") out.defaultValue = defaultValue;
      }

      if (type === "select" || type === "radio") {
        const options = Array.isArray(n.options) ? n.options : [];
        const optErrs = [];
        const normalizedOptions = [];
        const valueSet = new Set();
        options.forEach((oRaw, oIdx) => {
          const o = oRaw || {};
          const oLabel = String(o.label || "").trim();
          const oValue = String(o.value || "").trim();
          const oErr = {};
          if (!oLabel) oErr.label = "Enter a choice label.";
          if (!oValue) oErr.value = "Enter a choice value.";
          if (oValue) {
            if (valueSet.has(oValue)) oErr.value = "This choice value is already used.";
            else valueSet.add(oValue);
          }
          optErrs[oIdx] = oErr;
          if (Object.keys(oErr).length) return;
          normalizedOptions.push({ ...(o.id ? { id: o.id } : {}), label: oLabel, value: oValue });
        });

        if (normalizedOptions.length < 2) {
          rowErr.optionsMessage = "Add at least two choices.";
        }
        if (optErrs.some((e) => e && Object.keys(e).length)) {
          rowErr.options = optErrs;
        }
        if (typeof defaultValue === "string" && String(defaultValue).trim()) out.defaultValue = String(defaultValue);
        out.options = normalizedOptions;
      }

      notesErrors[idx] = rowErr;
      if (Object.keys(rowErr).length) return;
      normalizedNotes.push(out);
    });

    if (notesErrors.some((e) => e && Object.keys(e).length)) {
      errors.customNotes = "Check the custom fields below.";
    }

    const normalizedPaymentMethods = filterPaymentMethodsToOptions(paymentMethods, paymentMethodOptions);

    const payload = {
      currency: nextCurrency,
      currencies: nextCurrencies,
      startAt: nextStartAt,
      endAt: nextEndAt ? nextEndAt : null,
      goalAmount: goalN === null ? undefined : goalN,
      minimumDonation: minN,
      maximumDonation: maxN === null ? undefined : maxN,
      paymentMethods: normalizedPaymentMethods,
      allowOneTimeDonations: Boolean(oneTimeEnabled),
      // Always send the list while the feature is on, even when empty: omitting the key means
      // "leave unchanged" to the API, so deleting the last row would silently not stick (and the
      // post-save re-read would bring the rows back).
      suggestedAmounts: oneTimeEnabled ? normalizedSuggested : undefined,
      customNotes: normalizedNotes,
      allowRecurringDonations: Boolean(recurringEnabled),
      allowRecurringSplit: Boolean(allowRecurringSplit),
      allowFlexibleRecurringSchedule: Boolean(allowFlexibleRecurringSchedule),
      allowCustomRecurringSchedule: Boolean(allowCustomRecurringSchedule),
      recurringPresets: recurringEnabled ? normalizedPresets : undefined,
      enableTipping: Boolean(enableTipping),
      allowAnonymousDonations: Boolean(allowAnonymousDonations),
      showGlobalNote: Boolean(showGlobalNote),
      showOneTimeUpsell: Boolean(showOneTimeUpsell),
    };

    return { errors, payload, suggErrors, presetsErrors, notesErrors };
  }

  async function save({ goNext = false, silent = false } = {}) {
    if (!silent) setTopError("");

    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }
    if (!formId) {
      if (!silent) toast.error("Finish Basics first.");
      return { ok: false, error: "Finish Basics first." };
    }

    /*
      A published form cannot be changed here, so skip validation and the save. The admin must
      move it back to Draft first.
    */
    if (isPublished) {
      if (goNext) onExit?.({ nextStep: "causes" });
      return { ok: true };
    }

    const { errors, payload, suggErrors, presetsErrors, notesErrors } = validate({
      requireEnabledPreset: Boolean(goNext),
    });
    const scopedPayload = scopeGoalsDatesPayload(payload, section);

    const hadErrors = Boolean(
      Object.keys(shownFieldErrors).length ||
      shownSuggestedErrors.some((row) => row && Object.keys(row).length) ||
      shownRecurringPresetsErrors.some((row) => row && Object.keys(row).length) ||
      shownCustomNotesErrors.some((row) => row && Object.keys(row).length)
    );

    // Once validation has been shown, keep showing its live result. Fixing one field removes
    // only that field's error; the remaining errors stay visible.
    if (!silent && (goNext || hadErrors)) {
      setShowValidation(true);
      setRequirePresetOnDisplay(Boolean(goNext));
    }

    /* Save Draft keeps whatever is filled in. Only Next asks for the required fields. */
    if (goNext && Object.keys(errors).length) {
      if (!silent) toast.error("Check the highlighted fields below.");
      return { ok: false, error: "Check the highlighted fields below." };
    }

    if (!silent) setSaving(true);
    try {
      await updateAdminFormGoalsDates(formId, scopedPayload);
      if (!silent) {
        try {
          const res = await getAdminFormGoalsDates(formId);
          const d = normalizeGoalsDatesResponse(res);
          const availableCurrencyCodes = currencyOptions.map((item) => item.code);
          setCurrencies(normalizeSelectedCurrencies(d, availableCurrencyCodes));
          // A suggested-amount row that was just added but not filled in yet is intentionally never
          // persisted (blank rows are skipped by validate), so the server's copy doesn't contain it.
          // Re-applying that copy here would wipe the empty row the user is about to type into, so
          // keep any locally-added blank rows on top of the saved ones (not autosave-specific — a
          // manual save would drop them too).
          const savedSuggested = normalizeSuggestedAmountsState(d?.suggestedAmounts);
          const blankSuggestedDrafts = (Array.isArray(suggestedAmounts) ? suggestedAmounts : []).filter(
            (row) => !String(row?.value ?? "").trim() && !String(row?.description ?? "").trim()
          );
          setSuggestedAmounts(blankSuggestedDrafts.length ? [...savedSuggested, ...blankSuggestedDrafts] : savedSuggested);
          setCustomNotes(normalizeCustomNotesState(d?.customNotes));
          setAllowOneTimeDonations(d?.allowOneTimeDonations === undefined ? true : Boolean(d?.allowOneTimeDonations));
          setAllowRecurringDonations(Boolean(d?.allowRecurringDonations));
          setAllowRecurringSplit(d?.allowRecurringSplit === undefined ? true : Boolean(d?.allowRecurringSplit));
          setAllowFlexibleRecurringSchedule(d?.allowFlexibleRecurringSchedule === undefined ? true : Boolean(d?.allowFlexibleRecurringSchedule));
          setAllowCustomRecurringSchedule(d?.allowCustomRecurringSchedule === undefined ? true : Boolean(d?.allowCustomRecurringSchedule));
          setRecurringPresets(normalizeRecurringPresetsState(d?.recurringPresets, recurringPresets));
          setPaymentMethods(filterPaymentMethodsToOptions(d?.paymentMethods, paymentMethodOptions));
        } catch {}
      }
      if (!silent) toast.success("Goals & dates saved");
      onSaved?.();

      if (goNext) {
        onExit?.({ nextStep: "causes" });
      }
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save this step. Please try again.");
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  function validateSectionForNext() {
    if (isPublished) return { ok: true };
    const result = validate({ requireEnabledPreset: showRecurring });
    const messages = [];

    if (showGift) {
      if (result.errors.currencies) messages.push(result.errors.currencies);
      if (result.errors.minimumDonation) messages.push(result.errors.minimumDonation);
      if (result.errors.maximumDonation) messages.push(result.errors.maximumDonation);
      if (result.errors.suggestedAmounts) messages.push(result.errors.suggestedAmounts);
      if ((result.suggErrors || []).some((row) => row && Object.keys(row).length)) {
        if (!result.errors.suggestedAmounts) messages.push("Check the suggested amounts below.");
      }
    }

    if (showNotes) {
      if (result.errors.customNotes) messages.push(result.errors.customNotes);
      if ((result.notesErrors || []).some((row) => row && Object.keys(row).length)) {
        if (!result.errors.customNotes) messages.push("Check the custom fields below.");
      }
    }

    if (showRecurring) {
      if (result.errors.recurringPresets) messages.push(result.errors.recurringPresets);
      if ((result.presetsErrors || []).some((row) => row && Object.keys(row).length)) {
        if (!result.errors.recurringPresets) messages.push("Check the recurring presets below.");
      }
    }

    if (!messages.length) return { ok: true };
    setShowValidation(true);
    setRequirePresetOnDisplay(showRecurring);
    toast.error("Check the highlighted fields below.");
    const focusSection =
      section === "gift"
        ? "amount"
        : section === "recurring"
          ? "recurring"
          : section === "notes"
            ? "notes"
            : section === "details"
              ? "details"
              : section === "payment"
                ? "payment"
                : "";
    return { ok: false, error: messages[0], focusSection };
  }

  validateNextRef.current = validateSectionForNext;

  useEffect(() => {
    if (!guard?.registerValidator) return undefined;
    if (!showGift && !showDetails && !showRecurring && !showNotes) return undefined;
    const token = guard.registerValidator(() => validateNextRef.current?.() ?? { ok: true });
    return () => guard.clearValidator?.(token);
  }, [guard?.registerValidator, guard?.clearValidator, showGift, showDetails, showRecurring, showNotes]);

  if (loading) return <LoadingSkeleton />;

  if (!formId) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Finish Basics first to create the form.
          <div className="mt-4">
            <Button type="button" variant="outline" onClick={() => onExit?.({ nextStep: "basics" })}>
              Back to Basics
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  const disabled = saving || isPublished;
  const availableCurrencyCodes = currencyOptions.map((item) => item.code);
  const liveValidation = showValidation
    ? validate({ requireEnabledPreset: requirePresetOnDisplay })
    : null;
  const shownFieldErrors = liveValidation ? liveValidation.errors : {};
  const shownSuggestedErrors = liveValidation ? liveValidation.suggErrors : [];
  const shownRecurringPresetsErrors = liveValidation ? liveValidation.presetsErrors : [];
  const shownCustomNotesErrors = liveValidation ? liveValidation.notesErrors : [];

  const selectedCurrencies = normalizeSelectedCurrencies(currencies, availableCurrencyCodes);
  const primaryCurrency = selectedCurrencies[0] || "";

  return (
    <div className="space-y-4 md:space-y-6">
      <StepErrorSummary
        topError={topError}
        errors={[shownFieldErrors, shownSuggestedErrors, shownRecurringPresetsErrors, shownCustomNotesErrors]}
      />

      {showGift ? (
      <div className="space-y-5">
        {mode !== "page" ? (
        <SettingsGroup
          title={<>Currencies <span className="text-destructive">*</span></>}
          info="Donors can give in any of these. The first one is the form's main currency."
        >
          {currencyOptions.length ? (
            <div className="flex flex-wrap gap-2">
              {currencyOptions.map((c) => {
                const selected = selectedCurrencies.includes(c.code);
                return (
                  <Button
                    key={c.code}
                    type="button"
                    variant={selected ? "default" : "outline"}
                    aria-pressed={selected}
                    onClick={() =>
                      setCurrencies((prev) => {
                        const list = Array.isArray(prev) ? prev : [];
                        if (!list.includes(c.code)) return [...list, c.code];
                        // Keep at least one currency selected.
                        return list.length <= 1 ? list : list.filter((item) => item !== c.code);
                      })
                    }
                    disabled={disabled}
                    className="min-h-11 px-3 sm:min-h-9"
                  >
                    {c.label}
                  </Button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
              No exchange-rate currencies available. Add or sync currencies in admin settings first.
            </div>
          )}
          <FieldError message={shownFieldErrors.currencies} />
        </SettingsGroup>
        ) : null}

        {mode !== "donation" ? (
        <SettingsGroup
          title="Fundraising goal and timeline"
          description="The goal is optional. Leave the end date empty for an ongoing form."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goals-goal-amount">Fundraising Goal (Optional)</Label>
              <Input
                id="goals-goal-amount"
                value={goalAmount}
                onChange={(e) => setGoalAmount(e.target.value)}
                placeholder="5000"
                inputMode="decimal"
                disabled={disabled}
              />
              <FieldError message={shownFieldErrors.goalAmount} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goals-start-at">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <AdminDatePicker
                id="goals-start-at"
                value={startAt}
                onChange={(next) => setStartAt(next)}
                placeholder="Select a start date"
                disabled={disabled}
              />
              <FieldError message={shownFieldErrors.startAt} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goals-end-at">End Date (Optional)</Label>
              <AdminDatePicker
                id="goals-end-at"
                value={endAt}
                onChange={(next) => setEndAt(next)}
                placeholder="Select an end date"
                disabled={disabled}
              />
              <FieldError message={shownFieldErrors.endAt} />
            </div>
          </div>
        </SettingsGroup>
        ) : null}
      </div>
      ) : null}

      {(showGift || showDetails || showRecurring || showNotes) && mode !== "page" ? (
      <>
      {showGift ? (
      <div className="space-y-5">
        <SettingsGroup>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goals-minimum">
                Minimum Donation <span className="text-destructive">*</span>
              </Label>
              <Input
                id="goals-minimum"
                value={minimumDonation}
                onChange={(e) => setMinimumDonation(e.target.value)}
                placeholder="5"
                inputMode="decimal"
                disabled={disabled}
              />
              <FieldError message={shownFieldErrors.minimumDonation} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goals-maximum">Maximum Donation</Label>
              <Input
                id="goals-maximum"
                value={maximumDonation}
                onChange={(e) => setMaximumDonation(e.target.value)}
                placeholder="100"
                inputMode="decimal"
                disabled={disabled}
              />
              <FieldError message={shownFieldErrors.maximumDonation} />
            </div>
          </div>
        </SettingsGroup>

        <SettingsGroup>
          <SettingsRows>
            <SettingsRow
              title="Allow one-time donations"
              info="Let donors make a single payment."
              control={
                <Switch
                  checked={allowOneTimeDonations}
                  onCheckedChange={disabled ? () => {} : setAllowOneTimeDonations}
                  disabled={disabled}
                />
              }
            />
            <SettingsRow
              title="Enable tipping"
              info="Allow donors to add a platform tip."
              control={
                <Switch
                  checked={enableTipping}
                  onCheckedChange={disabled ? () => {} : setEnableTipping}
                  disabled={disabled}
                />
              }
            />
          </SettingsRows>
          <FieldError message={shownFieldErrors.allowOneTimeDonations} />
        </SettingsGroup>
      </div>
      ) : null}

      {showDetails ? (
      <SettingsGroup
        title="Donor privacy"
        info="How donor details are shown on the public donation feed."
      >
        <SettingsRows>
          <SettingsRow
            title="Allow anonymous donations"
            info="Let donors hide their name on the public donation feed."
            control={
              <Switch
                checked={allowAnonymousDonations}
                onCheckedChange={disabled ? () => {} : setAllowAnonymousDonations}
                disabled={disabled}
              />
            }
          />
          <SettingsRow
            title="Show global notes"
            info="Display the global custom fields configured in settings."
            control={
              <Switch
                checked={showGlobalNote}
                onCheckedChange={disabled ? () => {} : setShowGlobalNote}
                disabled={disabled}
              />
            }
          />
        </SettingsRows>
      </SettingsGroup>
      ) : null}

      {showGift ? (
      <>
      <SuggestedAmountsEditor
        currencyLabel={primaryCurrency || selectedCurrencies.join(", ")}
        value={suggestedAmounts}
        onChange={setSuggestedAmounts}
        disabled={disabled || !allowOneTimeDonations}
        errors={shownSuggestedErrors}
        required={Boolean(allowOneTimeDonations)}
        extraInfo={!allowOneTimeDonations ? "These presets apply to one-time gifts. Turn on one-time donations above to edit them." : ""}
      />
      </>
      ) : null}

      {showNotes ? (
      <CustomNotesEditor value={customNotes} onChange={setCustomNotes} disabled={disabled} errors={shownCustomNotesErrors} />
      ) : null}

      {showRecurring ? (
      <RecurringPresetsEditor
        allowRecurringDonations={allowRecurringDonations}
        onChangeAllowRecurringDonations={setAllowRecurringDonations}
        allowRecurringSplit={allowRecurringSplit}
        onChangeAllowRecurringSplit={setAllowRecurringSplit}
        allowFlexibleRecurringSchedule={allowFlexibleRecurringSchedule}
        onChangeAllowFlexibleRecurringSchedule={setAllowFlexibleRecurringSchedule}
        allowCustomRecurringSchedule={allowCustomRecurringSchedule}
        onChangeAllowCustomRecurringSchedule={setAllowCustomRecurringSchedule}
        value={recurringPresets}
        onChange={setRecurringPresets}
        disabled={disabled}
        errors={shownRecurringPresetsErrors}
        allowError={shownFieldErrors.allowRecurringDonations}
        sectionError={shownFieldErrors.recurringPresets}
        campaignStartDate={startAt}
        campaignEndDate={endAt}
        hideTitle={section !== "all"}
      />
      ) : null}

      </>
      ) : null}

      {showPayment ? (
        <>
        <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          Optional. Choose which payment methods this form can use. If selected, checkout only uses these methods and orchestration picks the best one. If none are selected, all enabled methods from Settings can be used.
        </p>
        {paymentMethodOptions.length ? (
            <div className="flex flex-wrap gap-2">
              {paymentMethodOptions.map((method) => {
                const key = `${method.provider}:${method.configurationId}`;
                const selected = Array.isArray(paymentMethods)
                  ? paymentMethods.some((m) => String(m?.provider || "").toLowerCase() === method.provider && String(m?.configurationId || "").trim() === method.configurationId)
                  : false;

                return (
                  <Button
                    key={key}
                    type="button"
                    variant={selected ? "default" : "outline"}
                    aria-pressed={selected}
                    onClick={() =>
                      setPaymentMethods((prev) => {
                        const list = normalizePaymentMethodsState(prev);
                        const exists = list.some((m) => m.provider === method.provider && m.configurationId === method.configurationId);
                        if (exists) return list.filter((m) => !(m.provider === method.provider && m.configurationId === method.configurationId));
                        return [...list, { provider: method.provider, configurationId: method.configurationId, name: method.name }];
                      })
                    }
                    disabled={disabled}
                    title={method.configurationId}
                    className="min-h-11 sm:min-h-9"
                  >
                    {getPaymentProviderLabel(method.provider)} · {method.name || "Unnamed"}
                  </Button>
                );
              })}
            </div>
        ) : (
          <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
            No enabled payment methods available. Enable a gateway configuration in Settings → Payment first.
          </div>
        )}
        </div>

        <SettingsGroup>
          <SettingsRows>
            <SettingsRow
              title={<>Show “Make your impact ongoing”</>}
              info={
                allowRecurringDonations
                  ? "Shown on the payment step after a one-time gift is chosen."
                  : "Turn on “Allow recurring donations” in Visual builder → Gift → Recurring donations to use this."
              }
              control={
                <Switch
                  checked={Boolean(showOneTimeUpsell)}
                  onCheckedChange={disabled || !allowRecurringDonations ? () => {} : setShowOneTimeUpsell}
                  disabled={disabled || !allowRecurringDonations}
                />
              }
            />
          </SettingsRows>
        </SettingsGroup>
        </>
      ) : null}

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        backDisabled={backDisabled}
        saveDisabled={isPublished}
        onBack={() => onExit?.({ nextStep: "basics" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepGoalsDates;
