"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown } from "lucide-react";
import { createAdminAddOn, updateAdminAddOn, getAdminCauses, getAdminDesignations } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import PricingBuilder from "./PricingBuilder";
import AdminSelect from "@/app/admin/components/AdminSelect";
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
import { Textarea } from "@/components/ui/textarea";

const EmojiPicker = dynamic(() => import("emoji-picker-react").then((m) => m.default || m), { ssr: false });

function EmojiPickerField({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [pickerSize, setPickerSize] = useState({ width: 320, height: 360 });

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
        aria-label="Choose icon"
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "h-9 w-full justify-between gap-2 px-3 font-normal",
        })}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-lg leading-none">{value || "🎁"}</span>
          <span className="truncate text-sm text-muted-foreground">Choose icon</span>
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

  const formula = String(pricingState?.formula || "").trim();
  if (!formula) return "Formula is required when using formula pricing.";

  const inputs = Array.isArray(pricingState?.inputs) ? pricingState.inputs : [];
  if (inputs.length === 0) return "At least one pricing input is required.";

  const keyRe = /^[a-z][a-z0-9_]*$/;
  const keys = [];
  for (const inp of inputs) {
    const key = String(inp?.key || "").trim();
    const label = String(inp?.label || "").trim();
    if (!key) return "Each pricing input must have a key.";
    if (!keyRe.test(key)) return `Invalid input key: ${key}`;
    if (keys.includes(key)) return `Duplicate input key: ${key}`;
    if (!label) return `Input "${key}" must have a label.`;
    keys.push(key);
  }

  return "";
}

const AddOnUpsertModal = ({ open, mode, addOn, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [iconEmoji, setIconEmoji] = useState("🎁");
  const [addonName, setAddonName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [amountFieldLabel, setAmountFieldLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [labelUnderAmount, setLabelUnderAmount] = useState("");
  const [enabled, setEnabled] = useState(true);
  // The add-on's own fund + designation, fixed at creation.
  const [fundCode, setFundCode] = useState("");
  const [designationCode, setDesignationCode] = useState("");
  const [fundOptions, setFundOptions] = useState([]);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);

  const [pricingMode, setPricingMode] = useState("fixed");
  const [pricingState, setPricingState] = useState({ formula: "", inputs: [] });

  const title = useMemo(() => (isEdit ? "Edit add-on" : "Create add-on"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save changes" : "Create add-on"), [isEdit]);

  // Fund codes come from existing causes; designations from the Designations list ("General" = none).
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setOptionsError("");
    (async () => {
      try {
        const [causesRes, designationsRes] = await Promise.all([
          getAdminCauses({ limit: "200" }),
          getAdminDesignations({ limit: "200" }),
        ]);
        if (!alive) return;
        const causes = causesRes?.data?.items || causesRes?.data?.data?.items || [];
        const designations = designationsRes?.data?.items || designationsRes?.data?.data?.items || [];
        const codes = Array.from(
          new Set(causes.map((c) => String(c?.fundCode || "").trim()).filter(Boolean))
        ).sort();
        setFundOptions(codes);
        setDesignationOptions(
          designations
            .map((d) => ({ code: String(d?.code || "").trim(), name: String(d?.name || d?.code || "").trim() }))
            .filter((d) => d.code)
        );
      } catch {
        if (alive) setOptionsError("Could not load fund codes and designations.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, optionsReloadKey]);

  useEffect(() => {
    if (!open) return;
    setError("");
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

    const t = String(addOn?.pricing?.type || "").toLowerCase();
    if (t === "formula") {
      setPricingMode("formula");
      setPricingState({
        formula: String(addOn?.pricing?.formula || ""),
        inputs: Array.isArray(addOn?.pricing?.inputs)
          ? addOn.pricing.inputs.map((i) => ({ key: String(i?.key || ""), label: String(i?.label || "") }))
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

    const payload = {
      iconEmoji: String(iconEmoji || "").trim(),
      addonName: String(addonName || "").trim(),
      amountFieldLabel: String(amountFieldLabel || "").trim(),
      amount: Number(String(amount || "").trim()),
      fundCode: String(fundCode || "").trim(),
      designationCode: String(designationCode || "").trim(),
      enabled: Boolean(enabled),
    };

    const sd = String(shortDescription || "").trim();
    if (sd) payload.shortDescription = sd;

    const lua = String(labelUnderAmount || "").trim();
    if (lua) payload.labelUnderAmount = lua;

    if (!payload.iconEmoji) {
      setError("Icon (emoji) is required.");
      return;
    }
    if (!payload.addonName) {
      setError("Add-on name is required.");
      return;
    }
    if (!payload.amountFieldLabel) {
      setError("Amount field label is required.");
      return;
    }
    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      setError("Amount must be a number greater than 0.");
      return;
    }
    if (!payload.fundCode) {
      setError("Fund code is required.");
      return;
    }

    const pricingError = validatePricing(pricingMode, pricingState);
    if (pricingError) {
      setError(pricingError);
      return;
    }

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
    { value: "", label: "Select a fund code…" },
    ...fundOptions.map((code) => ({ value: code, label: code })),
    ...(fundCode && !fundOptions.includes(fundCode) ? [{ value: fundCode, label: fundCode }] : []),
  ];

  const designationSelectOptions = [
    { value: "", label: "General" },
    ...designationOptions.map((d) => ({ value: d.code, label: `${d.name} (${d.code})` })),
    ...(designationCode && !designationOptions.some((d) => d.code === designationCode)
      ? [{ value: designationCode, label: designationCode }]
      : []),
  ];

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[720px]">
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
          <div className="space-y-5 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
              <div className="space-y-1.5">
                <Label htmlFor="addon-name">Add-on name <span className="text-destructive">*</span></Label>
                <Input
                  id="addon-name"
                  value={addonName}
                  onChange={(e) => setAddonName(e.target.value)}
                  placeholder='e.g. "Fitrana (Zakat al-Fitr)"'
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Icon <span className="text-destructive">*</span></Label>
                <EmojiPickerField value={iconEmoji} onChange={setIconEmoji} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addon-short-description">Short description</Label>
              <Input
                id="addon-short-description"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Optional"
                className="h-9"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="addon-amount">Amount (USD) <span className="text-destructive">*</span></Label>
                <Input
                  id="addon-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 12"
                  inputMode="decimal"
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addon-amount-label">Amount field label <span className="text-destructive">*</span></Label>
                <Input
                  id="addon-amount-label"
                  value={amountFieldLabel}
                  onChange={(e) => setAmountFieldLabel(e.target.value)}
                  placeholder="e.g. Amount per Person"
                  className="h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addon-label-under-amount">Label under amount</Label>
              <Textarea
                id="addon-label-under-amount"
                value={labelUnderAmount}
                onChange={(e) => setLabelUnderAmount(e.target.value)}
                className="min-h-[72px] resize-none"
                placeholder="Optional"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Fund code <span className="text-destructive">*</span></Label>
                <AdminSelect
                  value={fundCode}
                  onChange={setFundCode}
                  options={fundSelectOptions}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Defined on Funds. Cannot change per form.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Designation code</Label>
                <AdminSelect
                  value={designationCode}
                  onChange={setDesignationCode}
                  options={designationSelectOptions}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Blank means <strong>General</strong>.
                </p>
              </div>
            </div>

            <label htmlFor="addon-enabled" className="flex cursor-pointer items-center gap-3 rounded-xl bg-muted/30 px-4 py-3">
              <Checkbox id="addon-enabled" checked={enabled} onCheckedChange={setEnabled} />
              <span>
                <span className="block text-sm font-medium text-foreground">Enabled</span>
                <span className="block text-xs text-muted-foreground">Available for selection in forms.</span>
              </span>
            </label>

            <PricingBuilder
              mode={pricingMode}
              pricing={pricingState}
              baseUnitAmount={amount}
              onChangeMode={(m) => {
                if (m === "formula") {
                  setPricingMode("formula");
                  setPricingState((prev) => ({
                    formula: prev?.formula || "baseUnitAmount * persons",
                    inputs:
                      Array.isArray(prev?.inputs) && prev.inputs.length > 0
                        ? prev.inputs
                        : [{ key: "persons", label: "Number of persons" }],
                  }));
                } else {
                  setPricingMode("fixed");
                  setPricingState({ formula: "", inputs: [] });
                }
              }}
              onChangePricing={setPricingState}
            />
          </div>

          <DialogFooter className="mx-0 mb-0 border-t bg-background px-4 py-3 sm:px-6 sm:py-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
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
