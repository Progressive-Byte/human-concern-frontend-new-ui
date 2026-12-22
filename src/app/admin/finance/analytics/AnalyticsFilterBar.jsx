"use client";

import { useState } from "react";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "mtd", label: "MTD" },
  { value: "ytd", label: "YTD" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "custom", label: "Custom" },
];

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

const MORE_FILTER_KEYS = [
  "campaignId", "formId", "fundCode", "designationId", "donationType", "device",
  "source", "medium", "campaign", "touch", "term", "content",
  "transactionStatus", "donationId", "donorId", "email", "paymentTransactionId", "currency",
];

function FilterField({ label, children }) {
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

  const activeMore = MORE_FILTER_KEYS.filter((key) => Boolean(filters?.[key])).length;

  function handleRangeChange(nextRange) {
    const patch = { range: nextRange };
    if (nextRange !== "custom") {
      patch.from = "";
      patch.to = "";
    }
    onChange(patch);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-card p-2 ring-1 ring-foreground/10">
      <AdminSelect
        value={filters.range || "mtd"}
        onChange={handleRangeChange}
        options={RANGE_OPTIONS}
        ariaLabel="Date range"
        className="h-8 w-[132px] text-xs"
      />

      {filters.range === "custom" ? (
        <div className="flex items-center gap-1.5">
          <Input
            value={filters.from || ""}
            onChange={(e) => set("from")(e.target.value)}
            placeholder="From YYYY-MM-DD"
            aria-label="From date"
            className="h-8 w-[132px] text-xs"
          />
          <Input
            value={filters.to || ""}
            onChange={(e) => set("to")(e.target.value)}
            placeholder="To YYYY-MM-DD"
            aria-label="To date"
            className="h-8 w-[132px] text-xs"
          />
        </div>
      ) : null}

      <AdminSelect
        value={filters.bucket || ""}
        onChange={set("bucket")}
        options={GROUP_BY}
        ariaLabel="Group by"
        className="h-8 w-[112px] text-xs"
      />

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "h-8 gap-1.5 text-xs",
          })}
        >
          <SlidersHorizontal className="size-3.5" />
          More filters{activeMore ? ` (${activeMore})` : ""}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[430px] max-w-[calc(100vw-2rem)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FilterField label="Fundraising campaign">
              <AdminSelect
                value={filters.campaignId || ""}
                onChange={set("campaignId")}
                options={campaignOptions}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Cause code">
              <AdminSelect
                value={filters.fundCode || ""}
                onChange={set("fundCode")}
                options={fundOptions}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Designation">
              <AdminSelect
                value={filters.designationId || ""}
                onChange={set("designationId")}
                options={designationOptions}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Donation type">
              <AdminSelect
                value={filters.donationType || ""}
                onChange={set("donationType")}
                options={DONATION_TYPES}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Device">
              <AdminSelect
                value={filters.device || ""}
                onChange={set("device")}
                options={DEVICES}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Transaction status">
              <AdminSelect
                value={filters.transactionStatus || ""}
                onChange={set("transactionStatus")}
                options={TX_STATUSES}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Source (utm_source)">
              <AdminSelect
                value={filters.source || ""}
                onChange={set("source")}
                options={sourceOptions}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Medium (utm_medium)">
              <AdminSelect
                value={filters.medium || ""}
                onChange={set("medium")}
                options={mediumOptions}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Marketing campaign (utm_campaign)">
              <Input
                value={filters.campaign || ""}
                onChange={(e) => set("campaign")(e.target.value)}
                placeholder="ramadan2027"
                className="h-8 text-xs"
              />
            </FilterField>
            <FilterField label="Attribution touch">
              <AdminSelect
                value={filters.touch || ""}
                onChange={set("touch")}
                options={[
                  { value: "", label: "First or last" },
                  { value: "last", label: "Last touch" },
                  { value: "first", label: "First touch" },
                ]}
                className="h-8 w-full text-xs"
              />
            </FilterField>
            <FilterField label="Term (utm_term)">
              <Input
                value={filters.term || ""}
                onChange={(e) => set("term")(e.target.value)}
                placeholder="utm_term"
                className="h-8 text-xs"
              />
            </FilterField>
            <FilterField label="Content (utm_content)">
              <Input
                value={filters.content || ""}
                onChange={(e) => set("content")(e.target.value)}
                placeholder="utm_content"
                className="h-8 text-xs"
              />
            </FilterField>
            <FilterField label="HCI Donation ID">
              <Input
                value={filters.donationId || ""}
                onChange={(e) => set("donationId")(e.target.value)}
                placeholder="Invoice id"
                className="h-8 text-xs"
              />
            </FilterField>
            <FilterField label="Donor email">
              <Input
                value={filters.email || ""}
                onChange={(e) => set("email")(e.target.value)}
                placeholder="donor@example.com"
                className="h-8 text-xs"
              />
            </FilterField>
            <FilterField label="Payment transaction ID">
              <Input
                value={filters.paymentTransactionId || ""}
                onChange={(e) => set("paymentTransactionId")(e.target.value)}
                placeholder="pi_… / order id"
                className="h-8 text-xs"
              />
            </FilterField>
          </div>
        </PopoverContent>
      </Popover>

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
    </div>
  );
};

export default AnalyticsFilterBar;
