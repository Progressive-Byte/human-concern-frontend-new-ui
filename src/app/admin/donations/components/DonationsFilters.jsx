"use client";

import { Search, X } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DonationsFilters = ({
  q,
  status,
  datePreset,
  from,
  to,
  campaignId,
  formId,
  campaigns = [],
  forms = [],
  campaignsLoading = false,
  hasActiveFilters = false,
  viewControls = null,
  onChangeQ,
  onChangeStatus,
  onChangeDatePreset,
  onChangeFrom,
  onChangeTo,
  onChangeCampaign,
  onChangeForm,
  onClearFilters,
}) => {
  const preset = String(datePreset || "all");
  const showCustom = preset === "custom";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => onChangeQ?.(e.target.value)}
            placeholder="Search donor, email, ID..."
            aria-label="Search transactions"
            className="h-8 pl-9"
          />
        </div>

        <AdminSelect
          value={status}
          onChange={(next) => onChangeStatus?.(next)}
          options={[
            { value: "", label: "All statuses" },
            { value: "succeeded", label: "Succeeded" },
            { value: "failed", label: "Failed" },
            { value: "refunded", label: "Refunded" },
            { value: "processing", label: "Processing" },
          ]}
          ariaLabel="Status"
          className="h-8 w-full sm:w-[130px]"
        />

        <AdminSelect
          value={preset}
          onChange={(next) => onChangeDatePreset?.(next)}
          options={[
            { value: "all", label: "All time" },
            { value: "today", label: "Today" },
            { value: "last7", label: "Last 7 days" },
            { value: "last30", label: "Last 30 days" },
            { value: "thisMonth", label: "This month" },
            { value: "custom", label: "Custom" },
          ]}
          ariaLabel="Date"
          className="h-8 w-full sm:w-[130px]"
        />

        <AdminSelect
          value={campaignId}
          onChange={(next) => onChangeCampaign?.(next)}
          options={[{ value: "", label: "All campaigns" }, ...campaigns]}
          ariaLabel="Campaign"
          disabled={campaignsLoading}
          className="h-8 w-full sm:w-[160px]"
        />

        <AdminSelect
          value={formId}
          onChange={(next) => onChangeForm?.(next)}
          options={[{ value: "", label: "All forms" }, ...forms]}
          ariaLabel="Form"
          disabled={campaignsLoading}
          className="h-8 w-full sm:w-[160px]"
        />

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-8 gap-1.5 px-2.5 text-muted-foreground"
          >
            <X className="size-3.5" />
            Clear filters
          </Button>
        ) : null}
        </div>
        {viewControls ? <div className="flex items-center gap-2">{viewControls}</div> : null}
      </div>

      {showCustom ? (
        <div className="flex flex-wrap items-center gap-2">
          <AdminDatePicker
            value={from}
            onChange={(next) => onChangeFrom?.(next)}
            placeholder="From date"
            ariaLabel="From date"
            className="h-8 w-full sm:w-[170px]"
          />

          <AdminDatePicker
            value={to}
            onChange={(next) => onChangeTo?.(next)}
            placeholder="To date"
            ariaLabel="To date"
            className="h-8 w-full sm:w-[170px]"
          />
        </div>
      ) : null}
    </div>
  );
};

export default DonationsFilters;