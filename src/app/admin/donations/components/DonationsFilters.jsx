"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const DonationsFilters = ({
  q,
  status,
  limit,
  datePreset,
  from,
  to,
  campaignId,
  formId,
  campaigns = [],
  forms = [],
  campaignsLoading = false,
  onChangeQ,
  onChangeStatus,
  onChangeLimit,
  onChangeDatePreset,
  onChangeFrom,
  onChangeTo,
  onChangeCampaign,
  onChangeForm,
}) => {
  const preset = String(datePreset || "all");
  const showCustom = preset === "custom";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative w-full sm:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => onChangeQ?.(e.target.value)}
            placeholder="Search donor, campaign, form, ID..."
            aria-label="Search transactions"
            className="h-10 pl-9"
          />
        </div>
        <Field className="w-full sm:w-[150px]">
          <FieldLabel htmlFor="txn-status">Status</FieldLabel>
          <AdminSelect
            id="txn-status"
            value={status}
            onChange={(next) => onChangeStatus?.(next)}
            options={[
              { value: "", label: "All Status" },
              { value: "succeeded", label: "Succeeded" },
              { value: "failed", label: "Failed" },
              { value: "refunded", label: "Refunded" },
              { value: "processing", label: "Processing" },
            ]}
            className="h-8 w-full"
          />
        </Field>

        <Field className="w-full sm:w-[150px]">
          <FieldLabel htmlFor="txn-date">Date</FieldLabel>
          <AdminSelect
            id="txn-date"
            value={preset}
            onChange={(next) => onChangeDatePreset?.(next)}
            options={[
              { value: "all", label: "All Time" },
              { value: "today", label: "Today" },
              { value: "last7", label: "Last 7 days" },
              { value: "last30", label: "Last 30 days" },
              { value: "thisMonth", label: "This month" },
              { value: "custom", label: "Custom" },
            ]}
            className="h-8 w-full"
          />
        </Field>

        <Field className="w-full sm:w-[200px]">
          <FieldLabel htmlFor="txn-campaign">Campaign</FieldLabel>
          <AdminSelect
            id="txn-campaign"
            value={campaignId}
            onChange={(next) => onChangeCampaign?.(next)}
            options={[{ value: "", label: "All Campaigns" }, ...campaigns]}
            disabled={campaignsLoading}
            className="h-8 w-full"
          />
        </Field>

        <Field className="w-full sm:w-[200px]">
          <FieldLabel htmlFor="txn-form">Form</FieldLabel>
          <AdminSelect
            id="txn-form"
            value={formId}
            onChange={(next) => onChangeForm?.(next)}
            options={[{ value: "", label: "All Forms" }, ...forms]}
            disabled={campaignsLoading}
            className="h-8 w-full"
          />
        </Field>

        <Field className="w-full sm:w-[130px]">
          <FieldLabel htmlFor="txn-limit">Per page</FieldLabel>
          <AdminSelect
            id="txn-limit"
            value={String(limit || "20")}
            onChange={(next) => onChangeLimit?.(next)}
            options={[
              { value: "10", label: "10 / page" },
              { value: "20", label: "20 / page" },
              { value: "50", label: "50 / page" },
            ]}
            className="h-8 w-full"
          />
        </Field>
      </div>

      {showCustom ? (
        <div className="flex flex-wrap items-end gap-2">
          <Field className="w-full sm:w-[170px]">
            <FieldLabel htmlFor="txn-from">From</FieldLabel>
            <AdminDatePicker id="txn-from" value={from} onChange={(next) => onChangeFrom?.(next)} placeholder="Select date" className="h-8" />
          </Field>

          <Field className="w-full sm:w-[170px]">
            <FieldLabel htmlFor="txn-to">To</FieldLabel>
            <AdminDatePicker id="txn-to" value={to} onChange={(next) => onChangeTo?.(next)} placeholder="Select date" className="h-8" />
          </Field>
        </div>
      ) : null}
    </div>
  );
};

export default DonationsFilters;
