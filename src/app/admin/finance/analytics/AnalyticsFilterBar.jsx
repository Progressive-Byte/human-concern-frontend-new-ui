"use client";

import { useState } from "react";
import { Check, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import FilterSelectPill from "./FilterSelectPill";
import AnalyticsDateRangePicker from "./AnalyticsDateRangePicker";

const toList = (value) =>
  value
    ? String(value)
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];

const toCsv = (list) => (Array.isArray(list) && list.length ? list.join(",") : "");

const GROUP_BY = [
  { value: "", label: "Auto" },
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

const DONATION_TYPES = [
  { value: "", label: "All types" },
  { value: "one_time", label: "One-time" },
  { value: "recurring", label: "Recurring" },
];

const TX_STATUSES = [
  { value: "", label: "All statuses" },
  { value: "succeeded", label: "Succeeded" },
  { value: "pending,processing,requires_action", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const DEVICES = [
  { value: "desktop", label: "Desktop" },
  { value: "mobile", label: "Mobile" },
  { value: "tablet", label: "Tablet" },
  { value: "unknown", label: "Unknown" },
];

const TOUCH_OPTIONS = [
  { value: "", label: "First or last" },
  { value: "last", label: "Last touch" },
  { value: "first", label: "First touch" },
];

const DRAFT_KEYS = [
  "source",
  "campaignId",
  "fundCode",
  "designationId",
  "device",
  "donationType",
  "medium",
  "touch",
  "transactionStatus",
];

const FILTER_LABELS = {
  source: "Source",
  campaignId: "Campaign",
  formId: "Form",
  fundCode: "Fund",
  designationId: "Designation",
  device: "Device",
  donationType: "Donation type",
  medium: "Medium",
  touch: "Touch",
  transactionStatus: "Status",
  campaign: "UTM campaign",
  term: "UTM term",
  content: "UTM content",
  donationId: "Donation ID",
  donorId: "Donor ID",
  email: "Email",
  paymentTransactionId: "Payment transaction ID",
  currency: "Currency",
  bucket: "Group by",
};

function formatChipValue(key, value) {
  if (key === "bucket") {
    return GROUP_BY.find((item) => item.value === String(value))?.label || value;
  }
  if (key === "donationType") {
    return DONATION_TYPES.find((item) => item.value === String(value))?.label || value;
  }
  if (key === "transactionStatus") {
    return TX_STATUSES.find((item) => item.value === String(value))?.label || value;
  }
  if (key === "touch") {
    return TOUCH_OPTIONS.find((item) => item.value === String(value))?.label || value;
  }
  const list = toList(value);
  if (list.length > 1) return `${list.length} selected`;
  if (key === "device") {
    return DEVICES.find((item) => item.value === String(value))?.label || value;
  }
  return String(value);
}

function AdvancedField({ label, children, className = "" }) {
  return (
    <div className={`space-y-1.5 ${className}`.trim()}>
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function MultiChecklist({ label, values, options, onChange, allLabel }) {
  const [query, setQuery] = useState("");
  const selected = Array.isArray(values) ? values.map(String) : [];
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? options.filter((option) => String(option.label || "").toLowerCase().includes(needle))
    : options;

  function toggle(value) {
    const key = String(value);
    onChange(selected.includes(key) ? selected.filter((item) => item !== key) : [...selected, key]);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
        <span className="text-xs text-muted-foreground">
          {selected.length > 0 ? `${selected.length} selected` : allLabel}
        </span>
      </div>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={`Search ${label.toLowerCase()}...`}
        aria-label={`Search ${label}`}
        className="h-7 text-xs"
      />
      <div className="hc-mini-scroll max-h-28 space-y-0.5 overflow-y-auto rounded-lg bg-muted/30 p-1">
        {filtered.length === 0 ? (
          <div className="px-2 py-3 text-center text-xs text-muted-foreground">No matches</div>
        ) : (
          filtered.map((option) => {
            const key = String(option.value);
            const checked = selected.includes(key);
            return (
              <button
                key={key}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(key)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted"
              >
                <span
                  className={`flex size-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"
                  }`}
                >
                  {checked ? <Check className="size-3" /> : null}
                </span>
                <span className="truncate">{option.label}</span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

const AnalyticsFilterBar = ({ filters, options, onChange, onReset, optionsError, onRetryOptions }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const set = (key) => (value) => onChange({ [key]: value });

  const campaignOptions = (options.campaigns || []).map((c) => ({
    value: String(c.id),
    label: c.name,
  }));
  const fundOptions = (options.funds || []).map((f) => ({
    value: String(f.fundCode || f.id),
    label: f.fundCode ? `${f.fundCode} · ${f.name}` : f.name,
  }));
  const designationOptions = (options.designations || []).map((d) => ({
    value: String(d.id),
    label: d.name,
  }));
  const sourceOptions = [
    { value: "", label: "All sources" },
    ...(options.sources || []).map((s) => ({ value: s, label: s })),
  ];
  const mediumOptions = [
    { value: "", label: "All mediums" },
    ...(options.mediums || []).map((s) => ({ value: s, label: s })),
  ];

  const chipEntries = Object.entries(filters || {}).filter(
    ([key, value]) => Boolean(value) && !["range", "from", "to"].includes(key)
  );
  const moreActiveCount = Object.entries(filters || {}).filter(
    ([key, value]) => Boolean(value) && !["range", "from", "to", "bucket"].includes(key)
  ).length;
  const hasActiveFilter =
    chipEntries.length > 0 ||
    (filters?.range || "mtd") !== "mtd" ||
    Boolean(filters?.from || filters?.to);

  function buildDraft() {
    const next = {};
    for (const key of DRAFT_KEYS) next[key] = filters?.[key] || "";
    return next;
  }

  function handleOpenChange(next) {
    if (next) setDraft(buildDraft());
    setOpen(next);
  }

  function setDraftKey(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value || "" }));
  }

  function applyDraft() {
    const patch = {};
    for (const key of DRAFT_KEYS) patch[key] = draft?.[key] || "";
    onChange(patch);
    setOpen(false);
  }

  function clearDraft() {
    const next = {};
    for (const key of DRAFT_KEYS) next[key] = "";
    setDraft(next);
  }

  function toggleDevice(value) {
    const list = toList(draft?.device);
    const key = String(value);
    const next = list.includes(key) ? list.filter((item) => item !== key) : [...list, key];
    setDraftKey("device", toCsv(next));
  }

  const selectedDevices = toList(draft?.device);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <AnalyticsDateRangePicker filters={filters} onChange={onChange} />

        <FilterSelectPill
          label="Group by"
          value={filters.bucket || ""}
          options={GROUP_BY}
          onChange={set("bucket")}
          alwaysShowValue
        />

        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8 gap-1.5 rounded-lg text-xs",
            })}
          >
            <SlidersHorizontal className="size-3.5" />
            More filters
            {moreActiveCount ? (
              <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                {moreActiveCount}
              </span>
            ) : null}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[440px] max-w-[calc(100vw-2rem)] p-0">
            <div className="px-4 py-3">
              <div className="text-sm font-semibold text-foreground">More filters</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Narrow results by attribution, audience, or payment details.
              </div>
            </div>

            <div className="hc-mini-scroll max-h-[65vh] space-y-4 overflow-y-auto px-4 pb-4">
              {optionsError ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  <span>Filter options failed to load.</span>
                  <Button type="button" variant="outline" size="sm" onClick={onRetryOptions}>
                    Retry
                  </Button>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <AdvancedField label="Source">
                  <AdminSelect
                    value={draft.source || ""}
                    onChange={(next) => setDraftKey("source", next)}
                    options={sourceOptions}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
                <AdvancedField label="Donation type">
                  <AdminSelect
                    value={draft.donationType || ""}
                    onChange={(next) => setDraftKey("donationType", next)}
                    options={DONATION_TYPES}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Device</Label>
                <div className="flex flex-wrap gap-1.5">
                  {DEVICES.map((device) => {
                    const checked = selectedDevices.includes(device.value);
                    return (
                      <button
                        key={device.value}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleDevice(device.value)}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors ${
                          checked
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {checked ? <Check className="size-3" /> : null}
                        {device.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <MultiChecklist
                label="Campaign"
                values={toList(draft.campaignId)}
                options={campaignOptions}
                allLabel="All campaigns"
                onChange={(list) => setDraftKey("campaignId", toCsv(list))}
              />

              <MultiChecklist
                label="Fund"
                values={toList(draft.fundCode)}
                options={fundOptions}
                allLabel="All funds"
                onChange={(list) => setDraftKey("fundCode", toCsv(list))}
              />

              <MultiChecklist
                label="Designation"
                values={toList(draft.designationId)}
                options={designationOptions}
                allLabel="All designations"
                onChange={(list) => setDraftKey("designationId", toCsv(list))}
              />

              <div className="grid grid-cols-2 gap-3">
                <AdvancedField label="Medium">
                  <AdminSelect
                    value={draft.medium || ""}
                    onChange={(next) => setDraftKey("medium", next)}
                    options={mediumOptions}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
                <AdvancedField label="Touch">
                  <AdminSelect
                    value={draft.touch || ""}
                    onChange={(next) => setDraftKey("touch", next)}
                    options={TOUCH_OPTIONS}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
                <AdvancedField label="Status" className="col-span-2">
                  <AdminSelect
                    value={draft.transactionStatus || ""}
                    onChange={(next) => setDraftKey("transactionStatus", next)}
                    options={TX_STATUSES}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
              <button
                type="button"
                onClick={clearDraft}
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                Clear
              </button>
              <Button type="button" size="sm" onClick={applyDraft} className="h-7 px-3 text-xs">
                Apply
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {hasActiveFilter ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-8 gap-1.5 text-xs"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        ) : null}
      </div>

      {chipEntries.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {chipEntries.map(([key, value]) => {
            const label = FILTER_LABELS[key] || key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ [key]: "" })}
                aria-label={`Remove ${label} filter`}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted/70"
              >
                <span className="text-muted-foreground">{label}:</span>
                <span className="max-w-[160px] truncate">{formatChipValue(key, value)}</span>
                <X className="size-3 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export default AnalyticsFilterBar;
