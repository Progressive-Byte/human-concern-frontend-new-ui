"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminSelect from "@/app/admin/components/AdminSelect";

const RANGE_PRESETS = [
  { value: "today", label: "Today" },
  { value: "mtd", label: "MTD" },
  { value: "ytd", label: "YTD" },
  { value: "last7", label: "Last 7" },
  { value: "last30", label: "Last 30" },
  { value: "custom", label: "Custom" },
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

const GROUP_BY = [
  { value: "", label: "Auto" },
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
];

const DEVICES = [
  { value: "", label: "All devices" },
  { value: "desktop", label: "Desktop" },
  { value: "mobile", label: "Mobile" },
  { value: "tablet", label: "Tablet" },
  { value: "unknown", label: "Unknown" },
];

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>
      <AdminSelect
        value={value}
        onChange={onChange}
        options={options}
        placeholder={label}
        className="w-full"
      />
    </div>
  );
}

function TextFilter({ label, value, onChange, placeholder }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>
      <Input
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

const ReportFilterBar = ({ filters, options, onChange, onReset }) => {
  const [showMore, setShowMore] = useState(false);

  const set = (key) => (value) => onChange({ [key]: value });

  const campaignOptions = [{ value: "", label: "All campaigns" }, ...(options.campaigns || []).map((c) => ({ value: c.id, label: c.name }))];
  const fundOptions = [{ value: "", label: "All funds" }, ...(options.funds || []).map((f) => ({ value: f.fundCode || f.id, label: `${f.fundCode || "—"} · ${f.name}` }))];
  const designationOptions = [{ value: "", label: "All designations" }, ...(options.designations || []).map((d) => ({ value: d.id, label: d.name }))];
  const sourceOptions = [{ value: "", label: "All sources" }, ...(options.sources || []).map((s) => ({ value: s, label: s }))];
  const mediumOptions = [{ value: "", label: "All mediums" }, ...(options.mediums || []).map((s) => ({ value: s, label: s }))];

  const activeCount = Object.entries(filters || {}).filter(
    ([k, v]) => v && !["range", "from", "to"].includes(k)
  ).length;

  return (
    <Card className="hc-animate-fade-up gap-4 p-4">
      <div className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((r) => (
          <Button
            key={r.value}
            type="button"
            size="sm"
            variant={(filters.range || "mtd") === r.value ? "default" : "outline"}
            onClick={() => set("range")(r.value)}
            className="rounded-xl px-3.5 text-xs font-semibold"
          >
            {r.label}
          </Button>
        ))}
      </div>

      {filters.range === "custom" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <TextFilter label="From" value={filters.from} onChange={set("from")} placeholder="YYYY-MM-DD" />
          <TextFilter label="To" value={filters.to} onChange={set("to")} placeholder="YYYY-MM-DD" />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect label="Group by" value={filters.bucket} onChange={set("bucket")} options={GROUP_BY} />
        <FilterSelect label="Fundraising campaign" value={filters.campaignId} onChange={set("campaignId")} options={campaignOptions} />
        <FilterSelect label="Cause code" value={filters.fundCode} onChange={set("fundCode")} options={fundOptions} />
        <FilterSelect label="Designation" value={filters.designationId} onChange={set("designationId")} options={designationOptions} />
        <FilterSelect label="Donation type" value={filters.donationType} onChange={set("donationType")} options={DONATION_TYPES} />
        <FilterSelect label="Device" value={filters.device} onChange={set("device")} options={DEVICES} />
      </div>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => setShowMore((v) => !v)}
          className="px-0 text-xs font-semibold"
        >
          {showMore ? "Hide" : "More"} filters{activeCount ? ` (${activeCount} active)` : ""}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          Reset
        </Button>
      </div>

      {showMore ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterSelect label="Source (utm_source)" value={filters.source} onChange={set("source")} options={sourceOptions} />
          <FilterSelect label="Medium (utm_medium)" value={filters.medium} onChange={set("medium")} options={mediumOptions} />
          <TextFilter label="Marketing campaign (utm_campaign)" value={filters.campaign} onChange={set("campaign")} placeholder="ramadan2027" />
          <FilterSelect label="Attribution touch" value={filters.touch} onChange={set("touch")} options={[
            { value: "", label: "First or last" },
            { value: "last", label: "Last touch" },
            { value: "first", label: "First touch" },
          ]} />
          <TextFilter label="Term (utm_term)" value={filters.term} onChange={set("term")} placeholder="utm_term" />
          <TextFilter label="Content (utm_content)" value={filters.content} onChange={set("content")} placeholder="utm_content" />
          <FilterSelect label="Transaction status" value={filters.transactionStatus} onChange={set("transactionStatus")} options={TX_STATUSES} />
          <TextFilter label="HCI Donation ID" value={filters.donationId} onChange={set("donationId")} placeholder="Invoice id" />
          <TextFilter label="Donor email" value={filters.email} onChange={set("email")} placeholder="donor@example.com" />
          <TextFilter label="Payment transaction ID" value={filters.paymentTransactionId} onChange={set("paymentTransactionId")} placeholder="pi_… / order id" />
        </div>
      ) : null}
    </Card>
  );
};

export default ReportFilterBar;
