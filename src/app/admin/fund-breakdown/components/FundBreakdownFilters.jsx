"use client";

import { Search, X } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FundBreakdownFilters = ({
  q,
  onChangeQ,
  from,
  to,
  onChangeFrom,
  onChangeTo,
  currency,
  currencies = [],
  onChangeCurrency,
  campaigns = [],
  campaignIds = [],
  onChangeCampaignIds,
  forms = [],
  formIds = [],
  onChangeFormIds,
  hasActiveFilters = false,
  onClearFilters,
}) => {
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-[260px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => onChangeQ?.(e.target.value)}
            placeholder="Search fund code or cause name..."
            aria-label="Search funds"
            className="h-8 pl-9"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <AdminDatePicker
            value={from}
            onChange={(next) => onChangeFrom?.(next)}
            maxDate={to}
            placeholder="From date"
            ariaLabel="Payment date from"
            className="h-8 w-[132px]"
          />
          <AdminDatePicker
            value={to}
            onChange={(next) => onChangeTo?.(next)}
            minDate={from}
            placeholder="To date"
            ariaLabel="Payment date to"
            className="h-8 w-[132px]"
          />
        </div>

        <FilterSelectPill
          label="Currency"
          value={currency}
          onChange={(next) => onChangeCurrency?.(next)}
          options={[
            { value: "", label: "All currencies" },
            ...currencies.map((code) => ({ value: code, label: code })),
          ]}
        />

        <FilterMultiSelectPill
          label="Campaign"
          values={campaignIds}
          options={campaigns}
          allOptionLabel="All campaigns"
          onChange={onChangeCampaignIds}
        />

        <FilterMultiSelectPill
          label="Form"
          values={formIds}
          options={forms}
          allOptionLabel="All forms"
          onChange={onChangeFormIds}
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

      <div className="flex shrink-0 items-center gap-2">
        <TableColumnPicker tableKey="fund-breakdown" columns={getTableColumns("fund-breakdown")} />
      </div>
    </div>
  );
};

export default FundBreakdownFilters;
