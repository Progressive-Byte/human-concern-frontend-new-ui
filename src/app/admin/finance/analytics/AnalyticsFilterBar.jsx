"use client";

import { useState } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import FilterSelectPill from "./FilterSelectPill";
import FilterMultiSelectPill from "./FilterMultiSelectPill";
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
  { value: "", label: "All devices" },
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

const ADVANCED_KEYS = ["medium", "touch", "transactionStatus"];

const ADVANCED_LABELS = {
  medium: "Medium",
  touch: "Touch",
  transactionStatus: "Status",
};

function AdvancedField({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

const AnalyticsFilterBar = ({ filters, options, onChange, onReset }) => {
  const [open, setOpen] = useState(false);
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
  const deviceOptions = DEVICES.filter((d) => d.value).map((d) => ({
    value: d.value,
    label: d.label,
  }));

  const advancedActive = ADVANCED_KEYS.filter((key) => Boolean(filters?.[key]));
  const hasActiveFilter =
    advancedActive.length > 0 ||
    Boolean(filters.source || filters.campaignId || filters.fundCode || filters.designationId || filters.device || filters.donationType || filters.bucket) ||
    (filters.range || "mtd") !== "mtd";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <AnalyticsDateRangePicker filters={filters} onChange={onChange} />

        <FilterSelectPill
          label="Aggregation"
          value={filters.bucket || ""}
          options={GROUP_BY}
          onChange={set("bucket")}
          alwaysShowValue
        />
        <FilterSelectPill
          label="Source"
          value={filters.source || ""}
          options={sourceOptions}
          onChange={set("source")}
        />
        <FilterMultiSelectPill
          label="Campaign"
          values={toList(filters.campaignId)}
          options={campaignOptions}
          allOptionLabel="All campaigns"
          onChange={(next) => set("campaignId")(toCsv(next))}
        />
        <FilterMultiSelectPill
          label="Fund"
          values={toList(filters.fundCode)}
          options={fundOptions}
          allOptionLabel="All funds"
          onChange={(next) => set("fundCode")(toCsv(next))}
        />
        <FilterMultiSelectPill
          label="Designation"
          values={toList(filters.designationId)}
          options={designationOptions}
          allOptionLabel="All designations"
          onChange={(next) => set("designationId")(toCsv(next))}
        />
        <FilterMultiSelectPill
          label="Device"
          values={toList(filters.device)}
          options={deviceOptions}
          allOptionLabel="All devices"
          onChange={(next) => set("device")(toCsv(next))}
        />
        <FilterSelectPill
          label="Type"
          value={filters.donationType || ""}
          options={DONATION_TYPES}
          onChange={set("donationType")}
        />

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8 gap-1.5 rounded-lg text-xs",
            })}
          >
            <SlidersHorizontal className="size-3.5" />
            More
            {advancedActive.length ? (
              <span className="ml-0.5 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                {advancedActive.length}
              </span>
            ) : null}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[360px] max-w-[calc(100vw-2rem)] p-0">
            <div className="px-4 py-3">
              <div className="text-sm font-semibold text-foreground">More filters</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Narrow results by attribution or transaction details.
              </div>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-2 gap-3">
                <AdvancedField label="Medium">
                  <AdminSelect
                    value={filters.medium || ""}
                    onChange={set("medium")}
                    options={mediumOptions}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
                <AdvancedField label="Touch">
                  <AdminSelect
                    value={filters.touch || ""}
                    onChange={set("touch")}
                    options={TOUCH_OPTIONS}
                    className="h-8 w-full text-xs"
                  />
                </AdvancedField>
                <div className="col-span-2">
                  <AdvancedField label="Status">
                    <AdminSelect
                      value={filters.transactionStatus || ""}
                      onChange={set("transactionStatus")}
                      options={TX_STATUSES}
                      className="h-8 w-full text-xs"
                    />
                  </AdvancedField>
                </div>
              </div>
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

      {advancedActive.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">More filters:</span>
          {advancedActive.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onChange({ [key]: "" })}
              className="inline-flex items-center gap-1 rounded-full bg-muted/40 px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted"
            >
              <span className="text-muted-foreground">{ADVANCED_LABELS[key] || key}:</span>
              <span className="max-w-[160px] truncate">{filters[key]}</span>
              <X className="size-3 text-muted-foreground" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default AnalyticsFilterBar;
