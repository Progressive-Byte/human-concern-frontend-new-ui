"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";
import MultiSelectFilter from "./MultiSelectFilter";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

const SORT_OPTIONS = [
  { value: "amount:desc", label: "Amount (high → low)" },
  { value: "amount:asc", label: "Amount (low → high)" },
  { value: "fundCode:asc", label: "Cause code (A → Z)" },
  { value: "payments:desc", label: "Payments (high → low)" },
  { value: "lastPaymentAt:desc", label: "Last payment (newest)" },
];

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
  sort,
  order,
  onChangeSort,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search cause code or name..."
          aria-label="Search funds"
          className="h-8 pl-9"
        />
      </div>

      <AdminDatePicker
        value={from}
        onChange={(next) => onChangeFrom?.(next)}
        maxDate={to}
        placeholder="From date"
        ariaLabel="First payment from"
        className="h-8 w-full sm:w-[170px]"
      />

      <AdminDatePicker
        value={to}
        onChange={(next) => onChangeTo?.(next)}
        minDate={from}
        placeholder="To date"
        ariaLabel="First payment to"
        className="h-8 w-full sm:w-[170px]"
      />

      <AdminSelect
        value={currency}
        onChange={(next) => onChangeCurrency?.(next)}
        options={[{ value: "", label: "All Currencies" }, ...currencies.map((code) => ({ value: code, label: code }))]}
        ariaLabel="Currency"
        className="h-8 w-full sm:w-[150px]"
      />

      <div className="w-full sm:w-[220px]">
        <MultiSelectFilter
          options={campaigns}
          value={campaignIds}
          onChange={onChangeCampaignIds}
          placeholder="All Campaigns"
          ariaLabel="Campaign"
        />
      </div>

      <div className="w-full sm:w-[220px]">
        <MultiSelectFilter
          options={forms}
          value={formIds}
          onChange={onChangeFormIds}
          placeholder="All Forms"
          ariaLabel="Form"
        />
      </div>

      <AdminSelect
        value={`${sort}:${order}`}
        onChange={(next) => {
          const [nextSort, nextOrder] = String(next || "").split(":");
          onChangeSort?.(nextSort, nextOrder);
        }}
        options={SORT_OPTIONS}
        ariaLabel="Sort"
        className="h-8 w-full sm:ml-auto sm:w-[230px]"
      />

      <TableColumnPicker tableKey="fund-breakdown" columns={getTableColumns("fund-breakdown")} className="ml-auto" />
    </div>
  );
};

export default FundBreakdownFilters;