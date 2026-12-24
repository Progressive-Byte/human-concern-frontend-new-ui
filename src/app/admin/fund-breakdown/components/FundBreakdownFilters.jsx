"use client";

import { Search, X } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SORT_OPTIONS = [
  { value: "amount:desc", label: "Amount high to low" },
  { value: "amount:asc", label: "Amount low to high" },
  { value: "fundCode:asc", label: "Fund code A–Z" },
  { value: "payments:desc", label: "Payments high to low" },
  { value: "lastPaymentAt:desc", label: "Last payment newest" },
  { value: "lastPaymentAt:asc", label: "Last payment oldest" },
];

const FundBreakdownFilters = ({
  q,
  onChangeQ,
  from,
  to,
  onChangeFrom,
  onChangeTo,
  sort = "amount",
  order = "desc",
  onChangeSort,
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
  const sortValue = `${sort || "amount"}:${order || "desc"}`;

  function handleSortChange(value) {
    const [nextSort, nextOrder] = String(value || "amount:desc").split(":");
    onChangeSort?.(nextSort || "amount", nextOrder || "desc");
  }

  const clearButton = hasActiveFilters ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClearFilters}
      className="h-8 w-full gap-1.5 px-2.5 text-muted-foreground sm:w-auto"
    >
      <X className="size-3.5" />
      Clear filters
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:flex-1">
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

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-1.5">
          <AdminDatePicker
            value={from}
            onChange={(next) => onChangeFrom?.(next)}
            maxDate={to}
            placeholder="From date"
            ariaLabel="Payment date from"
            className="h-8 w-full sm:w-[132px]"
          />
          <AdminDatePicker
            value={to}
            onChange={(next) => onChangeTo?.(next)}
            minDate={from}
            placeholder="To date"
            ariaLabel="Payment date to"
            className="h-8 w-full sm:w-[132px]"
          />
        </div>

        <div className="hc-mini-scroll flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-1 [&_button]:shrink-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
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
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:hidden">
          <div className={hasActiveFilters ? "" : "col-span-2"}>
            <AdminSelect
              value={sortValue}
              onChange={handleSortChange}
              options={SORT_OPTIONS}
              ariaLabel="Sort funds"
              className="h-8 w-full text-xs"
            />
          </div>
          {clearButton ? <div>{clearButton}</div> : null}
        </div>

        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          {clearButton}
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <TableColumnPicker tableKey="fund-breakdown" columns={getTableColumns("fund-breakdown")} />
      </div>
    </div>
  );
};

export default FundBreakdownFilters;
