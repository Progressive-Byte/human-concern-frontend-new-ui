"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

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
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => onChangeQ?.(e.target.value)}
            placeholder="Search donor, campaign, form, ID..."
            aria-label="Search transactions"
            className="h-8 pl-9"
          />
        </div>

        <AdminSelect
          value={status}
          onChange={(next) => onChangeStatus?.(next)}
          options={[
            { value: "", label: "All Status" },
            { value: "succeeded", label: "Succeeded" },
            { value: "failed", label: "Failed" },
            { value: "refunded", label: "Refunded" },
            { value: "processing", label: "Processing" },
          ]}
          ariaLabel="Status"
          className="h-8 w-full sm:w-[150px]"
        />

        <AdminSelect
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
          ariaLabel="Date"
          className="h-8 w-full sm:w-[150px]"
        />

        <AdminSelect
          value={campaignId}
          onChange={(next) => onChangeCampaign?.(next)}
          options={[{ value: "", label: "All Campaigns" }, ...campaigns]}
          ariaLabel="Campaign"
          disabled={campaignsLoading}
          className="h-8 w-full sm:w-[200px]"
        />

        <AdminSelect
          value={formId}
          onChange={(next) => onChangeForm?.(next)}
          options={[{ value: "", label: "All Forms" }, ...forms]}
          ariaLabel="Form"
          disabled={campaignsLoading}
          className="h-8 w-full sm:w-[200px]"
        />

        <AdminSelect
          value={String(limit || "20")}
          onChange={(next) => onChangeLimit?.(next)}
          options={[
            { value: "10", label: "10 / page" },
            { value: "20", label: "20 / page" },
            { value: "50", label: "50 / page" },
          ]}
          ariaLabel="Per page"
          className="h-8 w-full sm:w-[130px]"
        />

        <TableColumnPicker tableKey="donations" columns={getTableColumns("donations")} className="ml-auto" />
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