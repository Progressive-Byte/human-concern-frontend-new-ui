"use client";

import { useState } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import FilterSelectPill from "./FilterSelectPill";
import AnalyticsDateRangePicker from "./AnalyticsDateRangePicker";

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

const ADVANCED_KEYS = [
  "medium", "campaign", "touch", "term", "content", "transactionStatus",
  "donationId", "donorId", "email", "paymentTransactionId", "currency",
];

const ADVANCED_LABELS = {
  medium: "Medium",
  campaign: "UTM campaign",
  touch: "Touch",
  term: "UTM term",
  content: "UTM content",
  transactionStatus: "Status",
  donationId: "Donation ID",
  donorId: "Donor ID",
  email: "Email",
  paymentTransactionId: "Payment ID",
  currency: "Currency",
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

  const campaignOptions = [
    { value: "", label: "All campaigns" },
    ...(options.campaigns || []).map((c) => ({ value: c.id, label: c.name })),
  ];
  const fundOptions = [
    { value: "", label: "All funds" },
    ...(options.funds || []).map((f) => ({
      value: f.fundCode || f.id,
      label: `${f.fundCode || "—"} · ${f.name}`,
    })),
  ];
  const designationOptions = [
    { value: "", label: "All designations" },
    ...(options.designations || []).map((d) => ({ value: d.id, label: d.name })),
  ];
  const sourceOptions = [
    { value: "", label: "All sources" },
    ...(options.sources || []).map((s) => ({ value: s, label: s })),
  ];
  const mediumOptions = [
    { value: "", label: "All mediums" },
    ...(options.mediums || []).map((s) => ({ value: s, label: s })),
  ];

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
        <FilterSelectPill
          label="Campaign"
          value={filters.campaignId || ""}
          options={campaignOptions}
          onChange={set("campaignId")}
        />
        <FilterSelectPill
          label="Fund"
          value={filters.fundCode || ""}
          options={fundOptions}
          onChange={set("fundCode")}
        />
        <FilterSelectPill
          label="Designation"
          value={filters.designationId || ""}
          options={designationOptions}
          onChange={set("designationId")}
        />
        <FilterSelectPill
          label="Device"
          value={filters.device || ""}
          options={DEVICES}
          onChange={set("device")}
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
          <PopoverContent align="start" className="w-[430px] max-w-[calc(100vw-2rem)] p-4">
            <div className="mb-3 text-sm font-semibold text-foreground">More filters</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdvancedField label="Medium (utm_medium)">
                <AdminSelect
                  value={filters.medium || ""}
                  onChange={set("medium")}
                  options={mediumOptions}
                  className="h-8 w-full text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Marketing campaign (utm_campaign)">
                <Input
                  value={filters.campaign || ""}
                  onChange={(e) => set("campaign")(e.target.value)}
                  placeholder="ramadan2027"
                  className="h-8 text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Attribution touch">
                <AdminSelect
                  value={filters.touch || ""}
                  onChange={set("touch")}
                  options={TOUCH_OPTIONS}
                  className="h-8 w-full text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Term (utm_term)">
                <Input
                  value={filters.term || ""}
                  onChange={(e) => set("term")(e.target.value)}
                  placeholder="utm_term"
                  className="h-8 text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Content (utm_content)">
                <Input
                  value={filters.content || ""}
                  onChange={(e) => set("content")(e.target.value)}
                  placeholder="utm_content"
                  className="h-8 text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Transaction status">
                <AdminSelect
                  value={filters.transactionStatus || ""}
                  onChange={set("transactionStatus")}
                  options={TX_STATUSES}
                  className="h-8 w-full text-xs"
                />
              </AdvancedField>
              <AdvancedField label="HCI Donation ID">
                <Input
                  value={filters.donationId || ""}
                  onChange={(e) => set("donationId")(e.target.value)}
                  placeholder="Invoice id"
                  className="h-8 text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Donor email">
                <Input
                  value={filters.email || ""}
                  onChange={(e) => set("email")(e.target.value)}
                  placeholder="donor@example.com"
                  className="h-8 text-xs"
                />
              </AdvancedField>
              <AdvancedField label="Payment transaction ID">
                <Input
                  value={filters.paymentTransactionId || ""}
                  onChange={(e) => set("paymentTransactionId")(e.target.value)}
                  placeholder="pi_… / order id"
                  className="h-8 text-xs"
                />
              </AdvancedField>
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
              className="inline-flex items-center gap-1 rounded-full border bg-muted/40 px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted"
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
