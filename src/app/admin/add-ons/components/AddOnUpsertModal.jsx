"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown } from "lucide-react";
import { createAdminAddOn, updateAdminAddOn, getAdminCauses, getAdminDesignations } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import PricingBuilder from "./PricingBuilder";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { buildAddOnFormulaLabel, calculateAddOnAmount } from "@/utils/addOnFormula";
import { formatCurrency } from "@/utils/helpers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const EmojiPicker = dynamic(() => import("emoji-picker-react").then((m) => m.default || m), { ssr: false });

function EmojiPickerField({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [pickerSize, setPickerSize] = useState({ width: 320, height: 360 });
  const hasCustomIcon = Boolean(value) && value !== "🎁";

  useEffect(() => {
    function updateSize() {
      if (typeof window === "undefined") return;
      const width = Math.max(240, Math.min(360, window.innerWidth - 48));
      const height = Math.max(260, Math.min(420, window.innerHeight - 260));
      setPickerSize({ width, height });
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={hasCustomIcon ? "Change icon" : "Choose icon"}
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "h-9 w-full justify-between gap-2 px-3 font-normal",
        })}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-lg leading-none">{value || "🎁"}</span>
          <span className="truncate text-sm text-muted-foreground">
            {hasCustomIcon ? "Change icon" : "Choose icon"}
          </span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        className="w-auto max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl p-0"
      >
        <EmojiPicker
          width={pickerSize.width}
          height={pickerSize.height}
          theme="light"
          lazyLoadEmojis
          searchPlaceholder="Search emoji..."
          onEmojiClick={(emojiData) => {
            onChange?.(emojiData?.emoji || "");
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function FormSection({ title, description, children }) {
  return (
    <section className="space-y-3">
      <div className="border-b border-border pb-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function FieldErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {children}
    </p>
  );
}

function invalidClass(message) {
  return message ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30" : "";
}

function buildPricingPayload(mode, pricingState, amountNumber) {
  if (mode !== "formula") return undefined;

  const formula = String(pricingState?.formula || "").trim();
  const inputs = Array.isArray(pricingState?.inputs) ? pricingState.inputs : [];

  const payload = { type: "formula" };

  if (Number.isFinite(amountNumber) && amountNumber > 0) payload.baseUnitAmount = amountNumber;

  payload.formula = formula;

  payload.inputs = inputs.map((inp) => {
    return {
      key: String(inp?.key || "").trim(),
      label: String(inp?.label || "").trim(),
    };
  });

  return payload;
}

function validatePricing(mode, pricingState) {
  if (mode !== "formula") return "";

  const inputs = Array.isArray(pricingState?.inputs) ? pricingState.inputs : [];
  if (inputs.length === 0) return "At least one variable is required.";

  const keyRe = /^[a-z][a-z0-9_]*$/;
  const keys = [];
  for (const inp of inputs) {
    const key = String(inp?.key || "").trim();
    const label = String(inp?.label || "").trim();
    if (!key) return "Each variable must have a variable name.";
    if (!keyRe.test(key)) return `Invalid variable name: ${key}`;
    if (keys.includes(key)) return `Duplicate variable name: ${key}`;
    if (!label) return `Variable "${key}" must have a name shown to donors.`;
    keys.push(key);
  }

  const formula = String(pricingState?.formula || "").trim();
  if (!formula) return "Formula is required when using formula pricing.";

  return "";
}

const FIELD_FOCUS_ORDER = [
  ["addonName", "addon-name"],
  ["addonAmount", "addon-amount"],
  ["addonAmountLabel", "addon-amount-label"],
  ["addonFundCode", "addon-fund-code"],
  ["pricing", "addon-pricing"],
];

function focusFirstError(errors) {
  const match = FIELD_FOCUS_ORDER.find(([key]) => errors[key]);
  if (!match) return;
  const targetId = match[1];
  requestAnimationFrame(() => {
    const element = document.getElementById(targetId);
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    const focusTarget =
      typeof element.focus === "function" ? element : element.querySelector?.("input,select,button");
    focusTarget?.focus?.({ preventScroll: true });
  });
}

const AddOnUpsertModal = ({ open, mode, addOn, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  const [iconEmoji, setIconEmoji] = useState("🎁");
  const [addonName, setAddonName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [amountFieldLabel, setAmountFieldLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [labelUnderAmount, setLabelUnderAmount] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [fundCode, setFundCode] = useState("");
  const [designationCode, setDesignationCode] = useState("");
  const [fundOptions, setFundOptions] = useState([]);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);

  const [pricingMode, setPricingMode] = useState("fixed");
  const [pricingState, setPricingState] = useState({ formula: "", inputs: [] });

  const title = useMemo(() => (isEdit ? "Edit add-on" : "Create add-on"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save changes" : "Create add-on"), [isEdit]);

  function clearFieldError(key) {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function requestClose() {
    if (loading) return;
    if (dirty && typeof window !== "undefined" && !window.confirm("Discard your changes?")) return;
    onClose?.();
  }

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setOptionsError("");
    setOptionsLoading(true);
    (async () => {
      try {
        const [causesRes, designationsRes] = await Promise.all([
          getAdminCauses({ limit: "200" }),
          getAdminDesignations({ limit: "200" }),
        ]);
        if (!alive) return;
        const causes = causesRes?.data?.items || causesRes?.data?.data?.items || [];
        const designations = designationsRes?.data?.items || designationsRes?.data?.data?.items || [];
        const fundByCode = new Map();
        for (const cause of causes) {
          const code = String(cause?.fundCode || "").trim();
          if (!code || fundByCode.has(code)) continue;
          fundByCode.set(code, {
            code,
            name: String(cause?.name || "").trim(),
          });
        }
        const codes = Array.from(fundByCode.values()).sort((a, b) =>
          String(a.name || a.code).localeCompare(String(b.name || b.code)),
        );
        setFundOptions(codes);
        setDesignationOptions(
          designations
            .map((d) => ({ code: String(d?.code || "").trim(), name: String(d?.name || d?.code || "").trim() }))
            .filter((d) => d.code)
        );
      } catch {
        if (alive) setOptionsError("Could not load funds and designations.");
      } finally {
        if (alive) setOptionsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, optionsReloadKey]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setErrors({});
    setDirty(false);
    setLoading(false);

    if (!isEdit) {
      setIconEmoji("🎁");
      setAddonName("");
      setShortDescription("");
      setAmountFieldLabel("");
      setAmount("");
      setLabelUnderAmount("");
      setEnabled(true);
      setFundCode("");
      setDesignationCode("");
      setPricingMode("fixed");
      setPricingState({ formula: "", inputs: [] });
      return;
    }

    setIconEmoji(String(addOn?.iconEmoji || "🎁"));
    setAddonName(String(addOn?.addonName || ""));
    setShortDescription(String(addOn?.shortDescription || ""));
    setAmountFieldLabel(String(addOn?.amountFieldLabel || ""));
    setAmount(addOn?.amount !== undefined && addOn?.amount !== null ? String(addOn.amount) : "");
    setLabelUnderAmount(String(addOn?.labelUnderAmount || ""));
    setEnabled(Boolean(addOn?.enabled));
    setFundCode(String(addOn?.fundCode || ""));
    setDesignationCode(String(addOn?.designationCode || ""));

    const type = String(addOn?.pricing?.type || "").toLowerCase();
    if (type === "formula") {
      setPricingMode("formula");
      setPricingState({
        formula: String(addOn?.pricing?.formula || ""),
        inputs: Array.isArray(addOn?.pricing?.inputs)
          ? addOn.pricing.inputs.map((input) => ({
              key: String(input?.key || ""),
              label: String(input?.label || ""),
            }))
          : [],
      });
    } else {
      setPricingMode("fixed");
      setPricingState({ formula: "", inputs: [] });
    }
  }, [open, isEdit, addOn]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const amountNumber = Number(String(amount || "").trim());
    const payload = {
      iconEmoji: String(iconEmoji || "").trim() || "🎁",
      addonName: String(addonName || "").trim(),
      amountFieldLabel: String(amountFieldLabel || "").trim(),
      amount: amountNumber,
      fundCode: String(fundCode || "").trim(),
      designationCode: String(designationCode || "").trim(),
      enabled: Boolean(enabled),
    };

    const shortDesc = String(shortDescription || "").trim();
    if (shortDesc) payload.shortDescription = shortDesc;

    const helperText = String(labelUnderAmount || "").trim();
    if (helperText) payload.labelUnderAmount = helperText;

    const nextErrors = {};
    if (!payload.addonName) nextErrors.addonName = "Add-on name is required.";
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      nextErrors.addonAmount = "Enter an amount greater than 0.";
    }
    if (!payload.amountFieldLabel) nextErrors.addonAmountLabel = "Field label is required.";
    if (!payload.fundCode) nextErrors.addonFundCode = "Fund code is required.";

    const pricingError = validatePricing(pricingMode, pricingState);
    if (pricingError) nextErrors.pricing = pricingError;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }
    setErrors({});

    const pricingPayload = buildPricingPayload(pricingMode, pricingState, payload.amount);
    if (pricingPayload) payload.pricing = pricingPayload;

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(addOn?.id || "");
        if (!id) throw new Error("Missing add-on id.");
        await updateAdminAddOn(id, payload);
        toast.success("Add-on updated");
      } else {
        await createAdminAddOn(payload);
        toast.success("Add-on created");
      }

      onSuccess?.();
      onClose?.();
    } catch (e2) {
      const msg = e2?.message || "Something went wrong.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const fundSelectOptions = [
    { value: "", label: optionsLoading ? "Loading funds…" : "Select a fund…" },
    ...fundOptions.map((fund) => ({
      value: fund.code,
      label: fund.name ? `${fund.name} (${fund.code})` : fund.code,
    })),
    ...(fundCode && !fundOptions.some((fund) => fund.code === fundCode)
      ? [{ value: fundCode, label: fundCode }]
      : []),
  ];

  const designationSelectOptions = [
    { value: "", label: optionsLoading ? "Loading designations…" : "General" },
    ...designationOptions.map((designation) => ({
      value: designation.code,
      label: `${designation.name} (${designation.code})`,
    })),
    ...(designationCode && !designationOptions.some((designation) => designation.code === designationCode)
      ? [{ value: designationCode, label: designationCode }]
      : []),
  ];

  const amountNumber = Number(String(amount || "").trim());
  const baseAmount = Number.isFinite(amountNumber) && amountNumber > 0 ? amountNumber : 0;
  const formulaInputs = Array.isArray(pricingState.inputs) ? pricingState.inputs : [];
  const missingVariableKey = formulaInputs.some((input) => !String(input?.key || "").trim());
  const previewInputValues = Object.fromEntries(
    formulaInputs
      .filter((input) => String(input?.key || "").trim())
      .map((input) => [String(input.key).trim(), 1]),
  );
  const previewPricing =
    pricingMode === "formula"
      ? {
          type: "formula",
          baseUnitAmount: baseAmount,
          formula: pricingState.formula,
          inputs: formulaInputs,
        }
      : { type: "fixed" };
  const previewAddOn = {
    amount: baseAmount,
    pricing: previewPricing,
    iconEmoji: iconEmoji || "🎁",
    name: String(addonName || "").trim() || "Add-on name",
    shortDescription,
    labelUnderAmount,
  };
  const hasFormula = pricingMode === "formula" && !missingVariableKey && String(pricingState.formula || "").trim();
  const previewTotal =
    pricingMode === "formula"
      ? hasFormula
        ? calculateAddOnAmount(previewAddOn, previewInputValues)
        : null
      : baseAmount;
  const previewFormula =
    hasFormula && previewTotal !== null
      ? buildAddOnFormulaLabel(previewAddOn, previewInputValues, "$")
      : null;

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) requestClose(); }}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]">
        <DialogHeader className="border-b px-4 py-4 sm:px-6 sm:py-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this add-on's pricing and details."
              : "Create a donation add-on for forms."}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <div className="px-4 pt-4 sm:px-6">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        {optionsError ? (
          <div className="px-4 pt-4 sm:px-6">
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{optionsError}</span>
                <Button type="button" variant="outline" size="sm" onClick={() => setOptionsReloadKey((key) => key + 1)}>
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-6 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            <FormSection title="Add-on details" description="Name and basic display details.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
                <div className="space-y-1.5">
                  <Label htmlFor="addon-name">Add-on name <span className="text-destructive">*</span></Label>
                  <Input
                    id="addon-name"
                    value={addonName}
                    onChange={(e) => {
                      setAddonName(e.target.value);
                      setDirty(true);
                      clearFieldError("addonName");
                    }}
                    placeholder='e.g. "Fitrana (Zakat al-Fitr)"'
                    aria-invalid={Boolean(errors.addonName)}
                    className={`h-9 ${invalidClass(errors.addonName)}`}
                  />
                  <FieldErrorText>{errors.addonName}</FieldErrorText>
                </div>

                <div className="space-y-1.5">
                  <Label>Icon</Label>
                  <EmojiPickerField
                    value={iconEmoji}
                    onChange={(next) => {
                      setIconEmoji(next);
                      setDirty(true);
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addon-short-description">
                  Short description <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="addon-short-description"
                  value={shortDescription}
                  onChange={(e) => {
                    setShortDescription(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Short text shown in the add-on list"
                  className="h-9"
                />
              </div>
            </FormSection>

            <FormSection title="Pricing" description="Set the amount and how the add-on is calculated.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="addon-amount">Amount (USD) <span className="text-destructive">*</span></Label>
                  <Input
                    id="addon-amount"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setDirty(true);
                      clearFieldError("addonAmount");
                    }}
                    placeholder="e.g. 12"
                    inputMode="decimal"
                    aria-invalid={Boolean(errors.addonAmount)}
                    className={`h-9 ${invalidClass(errors.addonAmount)}`}
                  />
                  <FieldErrorText>{errors.addonAmount}</FieldErrorText>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addon-amount-label">Field label <span className="text-destructive">*</span></Label>
                  <Input
                    id="addon-amount-label"
                    value={amountFieldLabel}
                    onChange={(e) => {
                      setAmountFieldLabel(e.target.value);
                      setDirty(true);
                      clearFieldError("addonAmountLabel");
                    }}
                    placeholder="e.g. Amount per Person"
                    aria-invalid={Boolean(errors.addonAmountLabel)}
                    className={`h-9 ${invalidClass(errors.addonAmountLabel)}`}
                  />
                  <FieldErrorText>{errors.addonAmountLabel}</FieldErrorText>
                  <p className="text-xs text-muted-foreground">Shown above the quantity input.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addon-label-under-amount">
                  Short helper text <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="addon-label-under-amount"
                  value={labelUnderAmount}
                  onChange={(e) => {
                    setLabelUnderAmount(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="e.g. Add yourself & dependants"
                  className="h-9"
                />
                <p className="text-xs text-muted-foreground">Shown under the add-on amount on the form.</p>
              </div>

              <div id="addon-pricing" tabIndex={-1} className="scroll-mt-4 outline-none">
                <PricingBuilder
                  mode={pricingMode}
                  pricing={pricingState}
                  baseUnitAmount={amount}
                  onChangeMode={(nextMode) => {
                    setDirty(true);
                    clearFieldError("pricing");
                    if (nextMode === "formula") {
                      setPricingMode("formula");
                      setPricingState({ formula: "", inputs: [] });
                    } else {
                      setPricingMode("fixed");
                      setPricingState({ formula: "", inputs: [] });
                    }
                  }}
                  onChangePricing={(next) => {
                    setPricingState(next);
                    setDirty(true);
                    clearFieldError("pricing");
                  }}
                />
              </div>
              <FieldErrorText>{errors.pricing}</FieldErrorText>

              <div className="rounded-xl border border-border bg-muted/20 p-4">
                <div className="text-xs font-medium text-muted-foreground">Donor preview</div>
                <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="shrink-0 text-xl leading-none">{iconEmoji || "🎁"}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {String(addonName || "").trim() || "Add-on name"}
                      </p>
                      {String(labelUnderAmount || shortDescription || "").trim() ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {String(labelUnderAmount || shortDescription).trim()}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-foreground">
                      {previewTotal === null ? "—" : formatCurrency(previewTotal, "USD")}
                    </p>
                    {previewFormula ? (
                      <p className="mt-0.5 max-w-[220px] text-[10px] leading-snug text-muted-foreground">
                        {previewFormula}
                      </p>
                    ) : null}
                  </div>
                </div>
                {pricingMode === "formula" ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Example uses 1 for each variable.
                  </p>
                ) : null}
              </div>
            </FormSection>

            <FormSection title="Assignment" description="Where this add-on's money is recorded.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="addon-fund-code">Fund code <span className="text-destructive">*</span></Label>
                  <AdminSelect
                    id="addon-fund-code"
                    value={fundCode}
                    onChange={(next) => {
                      setFundCode(next);
                      setDirty(true);
                      clearFieldError("addonFundCode");
                    }}
                    options={fundSelectOptions}
                    disabled={optionsLoading}
                    ariaLabel="Fund code"
                    className={`w-full ${invalidClass(errors.addonFundCode)}`}
                  />
                  <FieldErrorText>{errors.addonFundCode}</FieldErrorText>
                  <p className="text-xs text-muted-foreground">
                    Defined on Funds. Cannot change per form.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="addon-designation-code">
                    Designation code <span className="font-normal text-muted-foreground">(optional)</span>
                  </Label>
                  <AdminSelect
                    id="addon-designation-code"
                    value={designationCode}
                    onChange={(next) => {
                      setDesignationCode(next);
                      setDirty(true);
                    }}
                    options={designationSelectOptions}
                    disabled={optionsLoading}
                    ariaLabel="Designation code"
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Blank means <strong>General</strong>.
                  </p>
                </div>
              </div>
            </FormSection>

            <FormSection title="Availability">
              <label htmlFor="addon-enabled" className="flex cursor-pointer items-center gap-3 rounded-xl bg-muted/30 px-4 py-3">
                <Checkbox
                  id="addon-enabled"
                  checked={enabled}
                  onCheckedChange={(next) => {
                    setEnabled(next);
                    setDirty(true);
                  }}
                />
                <span>
                  <span className="block text-sm font-medium text-foreground">Enabled</span>
                  <span className="block text-xs text-muted-foreground">Available for selection in forms.</span>
                </span>
              </label>
            </FormSection>
          </div>

          <DialogFooter className="mx-0 mb-0 border-t bg-background px-4 py-3 sm:px-6 sm:py-4">
            <Button type="button" variant="outline" onClick={requestClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : primaryLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
export default AddOnUpsertModal;
