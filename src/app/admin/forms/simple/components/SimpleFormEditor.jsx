"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CircleDollarSign, CheckCircle2, ExternalLink, FileText, HeartHandshake, Megaphone, Monitor, PackagePlus, SlidersHorizontal, Smartphone } from "lucide-react";
import { useFormEditorGuard } from "@/app/admin/forms/components/FormEditorGuardProvider";
import { getAdminAddOns, getAdminSettingsExchangeRates } from "@/services/admin";
import { getSupportedCurrencyOptionsForCodes, normalizeSupportedCurrencyCodes } from "@/utils/currencies";
import PresetListEditor from "./PresetListEditor";
import PurposePicker from "./PurposePicker";
import SimpleFormPreview from "./SimpleFormPreview";
import SimpleFormControls from "./SimpleFormControls";
import CustomNotesEditor from "../../components/goalsDates/CustomNotesEditor";
import FieldError from "../../components/FieldError";
import { SettingsGroup, SettingsRow, SettingsRows } from "../../components/builder/SettingsBlocks";
import { SectionHeader, sectionStatusMeta } from "../../components/builder/sectionMeta";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const MAX_LABEL_LENGTH = 80;
const MAX_FEE_PERCENT = 20;
const MAX_CONSENT_TEXT_LENGTH = 300;
const DEFAULT_MARKETING_CONSENT_TEXT = "Yes, send me updates about this campaign and future appeals.";

/* The same rule as the advanced form: USD plus every currency with a saved exchange rate. */
function currencyOptionsFromRates(rates = []) {
  const codes = normalizeSupportedCurrencyCodes([
    "USD",
    ...(Array.isArray(rates) ? rates : []).map((item) => item?.currency),
  ]);
  return getSupportedCurrencyOptionsForCodes(codes).map((item) => item.code);
}

/* Keeps typed input numeric: digits with at most one dot and two decimals. */
function toDecimalInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");

  if (dot === -1) return cleaned;

  const whole = cleaned.slice(0, dot) || "0";
  const decimals = cleaned
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, 2);

  return `${whole}.${decimals}`;
}

function toFeePercentInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const dot = cleaned.indexOf(".");
  const normalized =
    dot === -1
      ? cleaned
      : `${cleaned.slice(0, dot) || "0"}.${cleaned.slice(dot + 1).replace(/\./g, "").slice(0, 2)}`;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return "";
  if (value > MAX_FEE_PERCENT) return String(MAX_FEE_PERCENT);
  return normalized;
}

function toRows(list) {
  const rows = Array.isArray(list) ? list : [];
  return rows.map((row) => ({
    amount: row?.amount === 0 || row?.amount ? String(row.amount) : "",
    description: String(row?.description || ""),
  }));
}

function previewSnapshot(source = {}) {
  return {
    displayName: String(source.displayName || ""),
    currencies: Array.isArray(source.currency) && source.currency.length ? source.currency : ["USD"],
    presets: Array.isArray(source.presets) ? source.presets : [],
    monthlyPresets: Array.isArray(source.monthlyPresets) ? source.monthlyPresets : [],
    defaultAmount: source.defaultAmount ?? "",
    defaultMonthlyAmount: source.defaultMonthlyAmount ?? "",
    allowRecurring: source.allowRecurringDonations === true,
    feePercent: source.feePercent ?? "",
    feeMinPercent: source.feeMinPercent ?? "",
    feeMaxPercent: source.feeMaxPercent ?? "",
    causeIds: Array.isArray(source.causeIds) ? source.causeIds : [],
    marketingConsentMode: source.marketingConsentMode || "checked",
    marketingConsentText: String(source.marketingConsentText || "").trim() || DEFAULT_MARKETING_CONSENT_TEXT,
    addonsEnabled: (Array.isArray(source.addOnIds) ? source.addOnIds : []).length > 0,
    addOnIds: Array.isArray(source.addOnIds) ? source.addOnIds : [],
    customNotes: Array.isArray(source.customNotes) ? source.customNotes : [],
  };
}

function customNoteIssue(note) {
  const n = note && typeof note === "object" ? note : {};
  if (!String(n.label || "").trim()) return "Enter a label for each custom field.";
  const type = String(n.type || "input");
  if (type === "select" || type === "radio") {
    const options = Array.isArray(n.options) ? n.options : [];
    const completeOptions = options.filter(
      (option) => String(option?.label || "").trim() && String(option?.value || "").trim()
    );
    if (completeOptions.length < 2) return "Add at least two choices.";
  }
  return "";
}

function isCompleteCustomNote(note) {
  return !customNoteIssue(note);
}

function addOnIdentifier(addOn) {
  return String(addOn?.id || addOn?._id || "");
}

/* The price the add-on already carries. A formula add-on shows the base its inputs multiply. */
function addOnPriceLabel(addOn) {
  const pricing = addOn?.pricing || {};
  const base =
    pricing.type === "formula" ? pricing.baseUnitAmount ?? addOn?.amount ?? 0 : addOn?.amount ?? 0;
  const amount = Number(base);
  if (!Number.isFinite(amount)) return "";

  const money = `$${amount.toFixed(2)}`;
  return pricing.type === "formula" ? `${money} base` : money;
}


function SimpleSection({ value, icon, title, description, status, children }) {
  return (
    <AccordionItem
      value={value}
      id={`simple-section-${value}`}
      className="scroll-mt-4 rounded-xl border bg-card px-3.5 sm:px-4"
    >
      <AccordionTrigger className="py-3 hover:no-underline">
        <span className="flex min-w-0 flex-1 items-start justify-between gap-3 pr-1">
          <SectionHeader
            icon={icon}
            title={<span className="underline-offset-2 group-hover/accordion-trigger:underline">{title}</span>}
            description={description}
            statusHint={status?.statusHint || ""}
          />
          <span className="flex shrink-0 items-center gap-1.5">
            {status?.statusLabel ? (
              <Badge variant={status.statusVariant} className={status.statusClassName}>
                {status.statusLabel}
              </Badge>
            ) : null}
            {status?.secondaryLabel ? (
              <Badge variant={status.secondaryVariant} className={status.secondaryClassName}>
                {status.secondaryLabel}
              </Badge>
            ) : null}
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent keepMounted>
        <div className="space-y-5 border-t pt-4">{children}</div>
      </AccordionContent>
    </AccordionItem>
  );
}

const SimpleFormEditor = ({ initial, busy, hasDraft, publishedAt, message, formId = "", onDisplayNameChange, onSubmit, onPublish, onPreview, onDiscard }) => {
  const guard = useFormEditorGuard();

  const [displayName, setDisplayName] = useState("");
  const [currencies, setCurrencies] = useState(["USD"]);
  const [currencyOptions, setCurrencyOptions] = useState(["USD"]);
  const [currencyRates, setCurrencyRates] = useState({});
  const [availableCauses, setAvailableCauses] = useState([]);
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [feePercent, setFeePercent] = useState("");
  const [feeMinPercent, setFeeMinPercent] = useState("");
  const [feeMaxPercent, setFeeMaxPercent] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [presets, setPresets] = useState(() => toRows([]));
  const [monthlyPresets, setMonthlyPresets] = useState(() => toRows([]));
  const [defaultPresetAmount, setDefaultPresetAmount] = useState("");
  const [defaultMonthlyAmount, setDefaultMonthlyAmount] = useState("");
  const [causeIds, setCauseIds] = useState([]);
  const [allowRecurring, setAllowRecurring] = useState(false);
  const [marketingConsentMode, setMarketingConsentMode] = useState("checked");
  const [marketingConsentText, setMarketingConsentText] = useState(DEFAULT_MARKETING_CONSENT_TEXT);
  const [addOnIds, setAddOnIds] = useState([]);
  const [customNotes, setCustomNotes] = useState([]);
  const [availableAddOns, setAvailableAddOns] = useState([]);
  const [addOnsLoading, setAddOnsLoading] = useState(true);
  const [addOnsError, setAddOnsError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState("");
  const [showValidation, setShowValidation] = useState(false);
  const [saveState, setSaveState] = useState("idle");
  const [openSections, setOpenSections] = useState(() => ["basics"]);
  const [previewData, setPreviewData] = useState(() => previewSnapshot(initial));
  const guardRef = useRef(guard);
  guardRef.current = guard;
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const latestKeyRef = useRef("");

  // `initial` is replaced after every save, publish and discard, so the fields always settle on
  // whatever the server actually stored.
  useEffect(() => {
    if (!initial) return;
    setDisplayName(String(initial.displayName || ""));
    const storedCurrencies = normalizeSupportedCurrencyCodes(
      Array.isArray(initial.currency) && initial.currency.length ? initial.currency : ["USD"]
    );
    setCurrencies(storedCurrencies.length ? storedCurrencies : ["USD"]);
    const feeValues = [initial.feePercent, initial.feeMinPercent, initial.feeMaxPercent];
    const hasFeeValues = feeValues.some((value) => value !== null && value !== undefined && Number(value) !== 0);
    const feeText = (value) => (!hasFeeValues || value === null || value === undefined ? "" : String(value));
    setFeePercent(feeText(initial.feePercent));
    setFeeMinPercent(feeText(initial.feeMinPercent));
    setFeeMaxPercent(feeText(initial.feeMaxPercent));
    setGoalAmount(initial.goalAmount === null || initial.goalAmount === undefined ? "" : String(initial.goalAmount));

    const presetRows = toRows(initial.presets);
    const monthlyRows = toRows(initial.monthlyPresets);
    setPresets(presetRows);
    setMonthlyPresets(monthlyRows);

    const monthlyChoices = monthlyRows.filter((row) => Number(row.amount) > 0);

    setDefaultPresetAmount(
      initial.defaultAmount === null || initial.defaultAmount === undefined
        ? presetRows[0]?.amount ?? ""
        : String(initial.defaultAmount)
    );
    setDefaultMonthlyAmount(
      initial.defaultMonthlyAmount === null || initial.defaultMonthlyAmount === undefined
        ? (monthlyChoices.length > 0 ? monthlyChoices : presetRows)[0]?.amount ?? ""
        : String(initial.defaultMonthlyAmount)
    );
    setCauseIds((Array.isArray(initial.causeIds) ? initial.causeIds : []).map((id) => String(id)));
    setAllowRecurring(initial.allowRecurringDonations === true);
    setMarketingConsentMode(
      ["checked", "unchecked", "hidden"].includes(String(initial.marketingConsentMode || ""))
        ? String(initial.marketingConsentMode)
        : "checked"
    );
    setMarketingConsentText(String(initial.marketingConsentText || "").trim() || DEFAULT_MARKETING_CONSENT_TEXT);
    setAddOnIds((Array.isArray(initial.addOnIds) ? initial.addOnIds : []).map((id) => String(id)));
    setCustomNotes(Array.isArray(initial.customNotes) ? initial.customNotes : []);
    setPreviewData(previewSnapshot(initial));
    setIsDirty(false);
    setSaveState("idle");
    setShowValidation(false);
  }, [initial]);

  /* Only currencies with a saved rate can actually be converted, so the rest are not offered. */
  useEffect(() => {
    let alive = true;

    getAdminSettingsExchangeRates()
      .then((res) => {
        if (!alive) return;
        const rates = Array.isArray(res?.data?.exchangeRates) ? res.data.exchangeRates : [];
        const options = currencyOptionsFromRates(rates);
        setCurrencyOptions(options.length ? options : ["USD"]);
        const rateMap = {};
        for (const row of rates) {
          const code = String(row?.currency || "").trim().toUpperCase();
          const rate = Number(row?.rate);
          if (code && Number.isFinite(rate) && rate > 0) rateMap[code] = rate;
        }
        setCurrencyRates(rateMap);
      })
      .catch(() => {
        if (alive) {
          setCurrencyOptions(["USD"]);
          setCurrencyRates({});
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  /* Drop a stored currency that has no rate, and keep at least one ticked. */
  useEffect(() => {
    setCurrencies((prev) => {
      const allowed = prev.filter((code) => currencyOptions.includes(code));
      return allowed.length ? allowed : [currencyOptions[0] || "USD"];
    });
  }, [currencyOptions]);

  /* The picker lists the platform's own add-ons, so a price is never typed on a form. */
  useEffect(() => {
    let alive = true;
    setAddOnsLoading(true);
    setAddOnsError("");

    getAdminAddOns({ page: "1", limit: "200", order: "asc", status: "active", enabled: "true" })
      .then((res) => {
        if (!alive) return;
        const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
        setAvailableAddOns(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (alive) setAddOnsError("Could not load the add-on list.");
      })
      .finally(() => {
        if (alive) setAddOnsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const feeMinNumber = feeMinPercent === "" ? null : Number(feeMinPercent);
  const feeMaxNumber = feeMaxPercent === "" ? null : Number(feeMaxPercent);
  const feeDefaultNumber = feePercent === "" ? null : Number(feePercent);
  const feeMinValue = Number.isFinite(feeMinNumber) ? feeMinNumber : null;
  const feeMaxValue = Number.isFinite(feeMaxNumber) ? feeMaxNumber : null;
  const feeDefaultValue = Number.isFinite(feeDefaultNumber) ? feeDefaultNumber : null;

  const feeErrors = { max: "", default: "" };
  if (feeMinValue !== null && feeMaxValue !== null && feeMinValue > feeMaxValue) {
    feeErrors.max = `Max (${feeMaxValue}%) is lower than Min (${feeMinValue}%).`;
  }
  if (feeDefaultValue !== null) {
    if (feeMinValue !== null && feeDefaultValue < feeMinValue) {
      feeErrors.default = `Default (${feeDefaultValue}%) is lower than Min (${feeMinValue}%).`;
    } else if (feeMaxValue !== null && feeDefaultValue > feeMaxValue) {
      feeErrors.default = `Default (${feeDefaultValue}%) is higher than Max (${feeMaxValue}%).`;
    }
  }
  const feeErrorList = [feeErrors.max, feeErrors.default].filter(Boolean);
  const feesValid = feeErrorList.length === 0;

  const buildPayload = useCallback(() => {
    const name = String(displayName || "").trim();
    if (name.length < 3) return null;

    const toAmounts = (list) =>
      list
        .map((row) => ({
          amount: Number(String(row?.amount ?? "").replace(/,/g, "").trim()),
          description: String(row?.description || "").trim(),
        }))
        .filter((row) => Number.isFinite(row.amount) && row.amount > 0);

    const parsePercent = (raw) => {
      const value = String(raw ?? "").trim();
      if (value === "") return null;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    };
    const parsedFee = parsePercent(feePercent);
    const parsedFeeMin = parsePercent(feeMinPercent);
    const parsedFeeMax = parsePercent(feeMaxPercent);

    let parsedGoal = null;
    const rawGoal = String(goalAmount).trim();
    if (rawGoal !== "") {
      const value = Number(rawGoal.replace(/,/g, ""));
      parsedGoal = Number.isFinite(value) && value > 0 ? value : null;
    }

    const presetAmounts = toAmounts(presets);
    const monthlyAmounts = toAmounts(monthlyPresets);

    const pickDefault = (raw, rows) => {
      const amount = Number(String(raw ?? "").replace(/,/g, "").trim());
      if (!Number.isFinite(amount) || amount <= 0) return null;
      if (rows.some((row) => row.amount === amount)) return amount;
      return rows.length > 0 ? rows[0].amount : null;
    };

    return {
      displayName: name,
      currency: currencies,
      feePercent: parsedFee,
      feeMinPercent: parsedFeeMin,
      feeMaxPercent: parsedFeeMax,
      goalAmount: parsedGoal,
      presets: presetAmounts,
      monthlyPresets: monthlyAmounts,
      defaultAmount: pickDefault(defaultPresetAmount, presetAmounts),
      defaultMonthlyAmount: pickDefault(
        defaultMonthlyAmount,
        monthlyAmounts.length > 0 ? monthlyAmounts : presetAmounts
      ),
      causeIds,
      allowRecurringDonations: allowRecurring === true,
      marketingConsentMode,
      marketingConsentText: String(marketingConsentText || "").trim() || DEFAULT_MARKETING_CONSENT_TEXT,
      addonsEnabled: addOnIds.length > 0,
      addOnIds,
      customNotes: (Array.isArray(customNotes) ? customNotes : []).filter(isCompleteCustomNote),
    };
  }, [
    addOnIds,
    allowRecurring,
    causeIds,
    currencies,
    customNotes,
    defaultMonthlyAmount,
    defaultPresetAmount,
    displayName,
    feeMaxPercent,
    feeMinPercent,
    feePercent,
    goalAmount,
    marketingConsentMode,
    marketingConsentText,
    monthlyPresets,
    presets,
  ]);

  function touch() {
    setIsDirty(true);
    guard?.markDirty?.();
  }

  /* At least one currency stays ticked; the first one in the list is the base. */
  function changeMarketingConsent(next) {
    setMarketingConsentMode(next);
    touch();
  }

  function toggleCurrency(code) {
    setCurrencies((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      if (list.includes(code)) {
        const next = list.filter((item) => item !== code);
        return next.length ? next : ["USD"];
      }
      return [...list, code];
    });
    touch();
  }

  // Lets the unsaved-changes dialog save the draft before letting the admin leave.
  useEffect(() => {
    if (!guard?.registerFlush) return undefined;

    const token = guard.registerFlush(async () => {
      const payload = buildPayload();
      if (!payload) return { ok: false, error: "Form name needs at least 3 characters." };

      const result = await onSubmitRef.current?.(payload, { background: true });
      if (result?.ok) {
        setPreviewData(previewSnapshot(payload));
        setIsDirty(false);
        setSaveState("saved");
        guard.markClean?.();
      }
      return result?.ok ? { ok: true } : { ok: false, error: result?.error || "Could not save." };
    });

    return () => guard.clearFlush?.(token);
  }, [guard, buildPayload]);

  const payload = buildPayload();
  const payloadKey = payload ? JSON.stringify(payload) : "";

  useEffect(() => {
    latestKeyRef.current = payloadKey;
    if (!isDirty || !payloadKey) return undefined;

    setSaveState("dirty");
    if (!feesValid) return undefined;

    const keyAtStart = payloadKey;
    const timer = window.setTimeout(async () => {
      setSaveState("saving");
      const result = await onSubmitRef.current?.(JSON.parse(keyAtStart), { background: true });
      if (latestKeyRef.current !== keyAtStart) return;
      if (result?.ok) {
        setPreviewData(previewSnapshot(JSON.parse(keyAtStart)));
        setIsDirty(false);
        setSaveState("saved");
        setError("");
        guardRef.current?.markClean?.();
      } else {
        setSaveState("error");
        if (result?.error) setError(result.error);
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [isDirty, payloadKey, feesValid]);

  async function run(action) {
    const payload = buildPayload();
    if (!payload) {
      setError("Form name needs at least 3 characters.");
      return;
    }

    setError("");
    const result = await action?.(payload);
    if (result?.ok) {
      setPreviewData(previewSnapshot(payload));
      setIsDirty(false);
      guard?.markClean?.();
    }
  }

  /* The page saves and makes the link; this only hands it the values on screen. */
  async function preview() {
    if (!feesValid) {
      setShowValidation(true);
      openAndScrollToSection("amounts");
      return;
    }
    const payload = buildPayload();
    if (!payload) {
      setError("Form name needs at least 3 characters.");
      return;
    }

    setError("");
    const result = await onPreview?.(payload);
    if (result?.ok) {
      setPreviewData(previewSnapshot(payload));
      setIsDirty(false);
      guard?.markClean?.();
    }
  }

  const nameOk = displayName.trim().length >= 3;
  const currencyOk = Array.isArray(currencies) && currencies.length > 0;
  const oneTimeOk = (Array.isArray(presets) ? presets : []).some(
    (row) => Number(String(row?.amount ?? "").replace(/,/g, "")) > 0
  );
  const purposesOk = Array.isArray(causeIds) && causeIds.length > 0;

  const nameError = showValidation && !nameOk ? "Form name needs at least 3 characters." : "";
  const amountErrors = [];
  if (showValidation) {
    if (!currencyOk) amountErrors.push("Choose at least one currency.");
    if (!oneTimeOk) amountErrors.push("Add at least one one-time amount.");
  }
  const purposesError = showValidation && !purposesOk ? "Select at least one purpose." : "";

  const customNoteErrors = showValidation
    ? (Array.isArray(customNotes) ? customNotes : []).map((note) => {
        const n = note && typeof note === "object" ? note : {};
        const out = {};
        if (!String(n.label || "").trim()) out.label = "Enter a field label.";
        const type = String(n.type || "input");
        if (type === "select" || type === "radio") {
          const options = Array.isArray(n.options) ? n.options : [];
          const completeOptions = options.filter(
            (option) => String(option?.label || "").trim() && String(option?.value || "").trim()
          );
          if (completeOptions.length < 2) out.optionsMessage = "Add at least two choices.";
        }
        return out;
      })
    : [];
  const customErrors = Array.from(
    new Set(customNoteErrors.flatMap((entry) => Object.values(entry)).filter(Boolean))
  );

  const basicsStatus = sectionStatusMeta({
    required: true,
    complete: nameOk,
    errors: nameError ? [nameError] : [],
  });
  const amountsStatus = sectionStatusMeta({
    required: true,
    complete: currencyOk && oneTimeOk && feesValid,
    errors: [...amountErrors, ...feeErrorList],
  });
  const purposesStatus = sectionStatusMeta({
    required: true,
    complete: purposesOk,
    errors: purposesError ? [purposesError] : [],
  });
  const marketingOn = marketingConsentMode !== "hidden";
  const marketingStatus = {
    required: false,
    statusLabel: marketingOn ? "On" : "Off",
    statusVariant: "outline",
    statusClassName: marketingOn
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-border bg-muted text-muted-foreground",
    secondaryLabel: marketingOn ? "Complete" : "Optional",
    secondaryVariant: "outline",
    secondaryClassName: marketingOn ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "",
    statusHint: "",
    statusErrors: [],
  };
  const addonsStatus = sectionStatusMeta({
    required: false,
    complete: addOnIds.length > 0,
    errors: [],
  });
  const customStatus = sectionStatusMeta({
    required: false,
    complete: (Array.isArray(customNotes) ? customNotes : []).some(isCompleteCustomNote),
    errors: customErrors,
  });

  function openAndScrollToSection(sectionKey) {
    setOpenSections((prev) => (prev.includes(sectionKey) ? prev : [...prev, sectionKey]));
    window.setTimeout(() => {
      const el = document.getElementById(`simple-section-${sectionKey}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function handlePublishClick() {
    const invalidSections = [];
    if (!nameOk) invalidSections.push("basics");
    if (!currencyOk || !oneTimeOk || !feesValid) invalidSections.push("amounts");
    if (!purposesOk) invalidSections.push("purposes");
    if ((Array.isArray(customNotes) ? customNotes : []).some((note) => Boolean(customNoteIssue(note)))) {
      invalidSections.push("custom");
    }

    if (invalidSections.length) {
      setShowValidation(true);
      setError("");
      openAndScrollToSection(invalidSections[0]);
      return;
    }
    return run(onPublish);
  }
  const previewAddOns = previewData.addonsEnabled
    ? availableAddOns.filter((addOn) => (previewData.addOnIds || []).includes(addOnIdentifier(addOn)))
    : [];
  const previewPurposes = (previewData.causeIds || [])
    .map((id) => availableCauses.find((cause) => String(cause?._id || cause?.id || "") === id))
    .filter(Boolean)
    .map((cause) => ({
      id: String(cause._id || cause.id || ""),
      name: String(cause.name || "Purpose"),
      iconEmoji: String(cause.iconEmoji || "").trim(),
    }));

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-muted p-3 sm:p-4">
      {formId ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          Changes are saved automatically. You can leave and come back anytime.
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="min-w-0 space-y-3">
        <Accordion multiple value={openSections} onValueChange={setOpenSections} className="space-y-3">
        <SimpleSection
          value="basics"
          icon={FileText}
          title="Basics"
          description="Name and basic settings for this form."
          status={basicsStatus}
        >
          {!formId ? (
            <Alert>
              <AlertDescription>
                Start here. Fill in Form Name. The draft is created automatically as you type.
              </AlertDescription>
            </Alert>
          ) : null}

          <SettingsGroup
            title={<>Form Name <span className="text-destructive">*</span></>}
            info="This is the heading donors see on the form."
          >
            <Input
              id="simple-form-name"
              value={displayName}
              maxLength={MAX_LABEL_LENGTH}
              disabled={busy}
              onChange={(e) => {
                const next = e.target.value;
                setDisplayName(next);
                onDisplayNameChange?.(next);
                touch();
              }}
              placeholder="e.g. General Donation"
            />
            <FieldError message={nameError} />
          </SettingsGroup>

          <SettingsGroup
            title="Form Goal"
            info="Optional target for this form. It appears in the forms list only."
          >
            <div className="max-w-[260px]">
              <div className="flex items-center gap-1 rounded-lg border bg-background px-3">
                <span aria-hidden="true" className="text-xs font-semibold text-muted-foreground">
                  {currencies[0] || "USD"}
                </span>
                <Input
                  value={goalAmount}
                  inputMode="decimal"
                  disabled={busy}
                  onChange={(e) => {
                    setGoalAmount(toDecimalInput(e.target.value));
                    touch();
                  }}
                  placeholder="e.g. 10000"
                  className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                />
              </div>
            </div>
          </SettingsGroup>
        </SimpleSection>

        <SimpleSection
          value="amounts"
          icon={CircleDollarSign}
          title="Amounts, fees & currencies"
          description="Currencies, preset amounts and platform fee."
          status={amountsStatus}
        >
          <SettingsGroup
            title={<>Currencies <span className="text-destructive">*</span></>}
            info="Tick every currency this form offers. The first one is the base. The amounts below are entered in the base currency and converted for the others using your saved rates."
          >
            <div className="flex flex-wrap gap-2">
              {currencyOptions.map((code) => {
                const checked = currencies.includes(code);
                return (
                  <Button
                    key={code}
                    type="button"
                    variant={checked ? "default" : "outline"}
                    aria-pressed={checked}
                    onClick={() => toggleCurrency(code)}
                    disabled={busy}
                    className="min-h-11 px-3 sm:min-h-9"
                  >
                    {code}
                    {currencies[0] === code ? (
                      <span className="ml-1.5 text-xs opacity-70">base</span>
                    ) : null}
                  </Button>
                );
              })}
            </div>
          </SettingsGroup>

          <PresetListEditor
            title={<>One-time Amounts <span className="text-destructive">*</span></>}
            hint="Choose the amount the form starts on. Add a short description to each one."
            currencyLabel={currencies[0] || "USD"}
            presets={presets}
            defaultAmount={defaultPresetAmount}
            onChange={setPresets}
            onDefaultChange={setDefaultPresetAmount}
            onDirty={touch}
            disabled={busy}
          />
          <FieldError message={showValidation && !oneTimeOk ? "Add at least one one-time amount." : ""} />

          <PresetListEditor
            title="Monthly Amounts"
            hint="Optional. These are used when a donor switches the form to monthly. Choose the amount monthly starts on."
            amountPlaceholder="Amount / month"
            currencyLabel={currencies[0] || "USD"}
            presets={monthlyPresets}
            defaultAmount={defaultMonthlyAmount}
            onChange={setMonthlyPresets}
            onDefaultChange={setDefaultMonthlyAmount}
            onDirty={touch}
            disabled={busy}
            collapsed={!allowRecurring}
            toggle={
              <div className="flex h-8 items-center gap-2">
                <Switch
                  id="simple-allow-monthly"
                  checked={allowRecurring}
                  disabled={busy}
                  onCheckedChange={(next) => {
                    setAllowRecurring(Boolean(next));
                    touch();
                  }}
                />
                <Label
                  htmlFor="simple-allow-monthly"
                  className={`cursor-pointer text-sm ${allowRecurring ? "font-medium text-foreground" : "text-muted-foreground"}`}
                >
                  Allow monthly donations
                </Label>
              </div>
            }
          />

          <SettingsGroup
            title="Platform Fee"
            info="The fee slider. The donor can pick a percent between Min and Max, and Default is where it starts. Leave all three empty to show no slider."
          >
            <div className="rounded-lg bg-muted/30 p-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">Min %</Label>
                  <Input
                    value={feeMinPercent}
                    inputMode="numeric"
                    disabled={busy}
                    onChange={(e) => {
                      setFeeMinPercent(toFeePercentInput(e.target.value));
                      touch();
                    }}
                    placeholder="0"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">Max %</Label>
                  <Input
                    value={feeMaxPercent}
                    inputMode="numeric"
                    disabled={busy}
                    onChange={(e) => {
                      setFeeMaxPercent(toFeePercentInput(e.target.value));
                      touch();
                    }}
                    placeholder={`0-${MAX_FEE_PERCENT}`}
                    className="h-9"
                  />
                  <FieldError message={feeErrors.max} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground">Default %</Label>
                  <Input
                    value={feePercent}
                    inputMode="numeric"
                    disabled={busy}
                    onChange={(e) => {
                      setFeePercent(toFeePercentInput(e.target.value));
                      touch();
                    }}
                    placeholder="Start"
                    className="h-9"
                  />
                  <FieldError message={feeErrors.default} />
                </div>
              </div>
            </div>
          </SettingsGroup>
        </SimpleSection>

        <SimpleSection
          value="purposes"
          icon={HeartHandshake}
          title="Donation Purposes"
          description="These come from your Funds list."
          status={purposesStatus}
        >
          <PurposePicker
            selectedIds={causeIds}
            onChange={setCauseIds}
            onCausesLoaded={setAvailableCauses}
            onDirty={touch}
            disabled={busy}
          />
          <FieldError message={purposesError} />
        </SimpleSection>

        <div className="flex items-center gap-3 pt-2">
          <span className="text-sm font-semibold text-foreground">Optional settings</span>
          <span className="shrink-0 text-xs text-muted-foreground">You can publish without these.</span>
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>

        <SimpleSection
          value="marketing"
          icon={Megaphone}
          title="Marketing Opt-in"
          description="How the “email updates” checkbox starts in this popup."
          status={marketingStatus}
        >
          <SettingsGroup>
            <SettingsRows>
              <SettingsRow
                title="Show email updates consent"
                info="When off, the checkbox is hidden and no consent is collected."
                control={
                  <Switch
                    checked={marketingConsentMode !== "hidden"}
                    onCheckedChange={(on) => {
                      setMarketingConsentMode((prev) =>
                        on ? (prev === "hidden" ? "checked" : prev) : "hidden"
                      );
                      touch();
                    }}
                    disabled={busy}
                  />
                }
              />
            </SettingsRows>

            {marketingConsentMode !== "hidden" ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="simple-consent-text">Consent text</Label>
                  <Textarea
                    id="simple-consent-text"
                    value={marketingConsentText}
                    maxLength={MAX_CONSENT_TEXT_LENGTH}
                    rows={2}
                    disabled={busy}
                    onChange={(e) => {
                      setMarketingConsentText(e.target.value);
                      touch();
                    }}
                    placeholder={DEFAULT_MARKETING_CONSENT_TEXT}
                  />
                  <div className="text-xs text-muted-foreground">
                    Shown beside the email updates checkbox. {marketingConsentText.length}/{MAX_CONSENT_TEXT_LENGTH}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Default state</Label>
                <RadioGroup
                  value={marketingConsentMode}
                  onValueChange={changeMarketingConsent}
                  disabled={busy}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  <div
                    onClick={() => !busy && changeMarketingConsent("checked")}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 ${
                      marketingConsentMode === "checked" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem value="checked" id="simple-consent-default-checked" disabled={busy} />
                    <Label htmlFor="simple-consent-default-checked" className="cursor-pointer text-sm font-medium">
                      Checked by default
                    </Label>
                  </div>
                  <div
                    onClick={() => !busy && changeMarketingConsent("unchecked")}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 ${
                      marketingConsentMode === "unchecked" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem value="unchecked" id="simple-consent-default-unchecked" disabled={busy} />
                    <Label htmlFor="simple-consent-default-unchecked" className="cursor-pointer text-sm font-medium">
                      Unchecked by default
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              </>
            ) : null}
          </SettingsGroup>
        </SimpleSection>

        <SimpleSection
          value="addons"
          icon={PackagePlus}
          title="Add-ons"
          description="Optional extras shown beside the amount. Pick them from the platform's add-ons; their price and fund code stay there, so nothing is typed twice."
          status={addonsStatus}
        >
          <div className="flex max-h-[360px] flex-col gap-2 overflow-y-auto pr-1">
            {addOnsLoading ? (
              <p className="text-sm text-muted-foreground">Loading add-ons…</p>
            ) : addOnsError ? (
              <p className="text-sm text-destructive">{addOnsError}</p>
            ) : availableAddOns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active add-ons yet. Create one under Add-ons first.
              </p>
            ) : (
              availableAddOns.map((addOn) => {
                const id = addOnIdentifier(addOn);
                const checked = addOnIds.includes(id);

                return (
                  <label
                    key={id}
                    title={addOn.shortDescription || addOn.addonName}
                    className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 ${
                      checked ? "border-primary/40 bg-primary/5" : ""
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      disabled={busy}
                      onCheckedChange={() => {
                        setAddOnIds((prev) =>
                          prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
                        );
                        touch();
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium text-foreground">
                          {addOn.iconEmoji ? `${addOn.iconEmoji} ` : ""}
                          {addOn.addonName}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                          {addOnPriceLabel(addOn)}
                        </span>
                      </span>
                      {addOn.shortDescription ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {addOn.shortDescription}
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </SimpleSection>

        <SimpleSection
          value="custom"
          icon={SlidersHorizontal}
          title="Custom Fields"
          description="Extra questions asked at checkout. Give it a label and pick an answer type."
          status={customStatus}
        >
          <CustomNotesEditor
            title=""
            hideDescription
            value={customNotes}
            errors={customNoteErrors}
            onChange={(next) => {
              setCustomNotes(next);
              touch();
            }}
            disabled={busy}
          />
        </SimpleSection>
        </Accordion>
        </div>

        <div className="relative z-10 min-w-0 xl:-mt-10">
          <div className="space-y-2 xl:sticky xl:top-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => preview()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Live preview
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </button>
              {saveState === "saving" ? (
                <span className="text-xs text-muted-foreground">Updating preview…</span>
              ) : null}
              <div className="ml-auto flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={previewDevice === "desktop" ? "default" : "ghost"}
                  aria-pressed={previewDevice === "desktop"}
                  onClick={() => setPreviewDevice("desktop")}
                  className={`gap-1.5 ${previewDevice === "desktop" ? "shadow-sm" : "text-muted-foreground"}`}
                >
                  <Monitor className="size-4" />
                  <span className="hidden sm:inline">Desktop</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewDevice === "mobile" ? "default" : "ghost"}
                  aria-pressed={previewDevice === "mobile"}
                  onClick={() => setPreviewDevice("mobile")}
                  className={`gap-1.5 ${previewDevice === "mobile" ? "shadow-sm" : "text-muted-foreground"}`}
                >
                  <Smartphone className="size-4" />
                  <span className="hidden sm:inline">Mobile</span>
                </Button>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border bg-[#f3f3f3] p-3 sm:p-4">
              <div
                className={`mx-auto h-[760px] max-h-[calc(100dvh-12rem)] min-h-[480px] overflow-y-auto rounded-2xl bg-[#f3f3f3] p-3 sm:p-4 ${
                  previewDevice === "mobile" ? "w-full max-w-[390px]" : "w-full"
                }`}
              >
                <SimpleFormPreview
                  displayName={previewData.displayName}
                  currencies={previewData.currencies}
                  currencyRates={currencyRates}
                  presets={previewData.presets}
                  monthlyPresets={previewData.monthlyPresets}
                  defaultAmount={previewData.defaultAmount}
                  defaultMonthlyAmount={previewData.defaultMonthlyAmount}
                  allowRecurring={previewData.allowRecurring}
                  feePercent={previewData.feePercent}
                  feeMinPercent={previewData.feeMinPercent}
                  feeMaxPercent={previewData.feeMaxPercent}
                  purposes={previewPurposes}
                  marketingConsentMode={previewData.marketingConsentMode}
                  marketingConsentText={previewData.marketingConsentText}
                  addOns={previewAddOns}
                  customNotes={previewData.customNotes}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-10">
        <SimpleFormControls
          isBusy={busy}
          isDirty={isDirty}
          hasDraft={hasDraft}
          publishedAt={publishedAt}
          saveState={saveState}
          message={error || message?.text}
          messageTone={error ? "bad" : message?.tone}
          onPublish={() => handlePublishClick()}
          onDiscard={onDiscard}
        />
      </div>
    </div>
  );
};

export default SimpleFormEditor;
