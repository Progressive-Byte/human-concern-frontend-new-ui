"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import MultiSelectFilter from "./MultiSelectFilter";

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
    <div className="flex flex-wrap items-end gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search cause code or name..."
          aria-label="Search funds"
          className="h-10 pl-9"
        />
      </div>

      <Field className="w-full sm:w-[170px]">
        <FieldLabel htmlFor="fund-from">First payment from</FieldLabel>
        <AdminDatePicker id="fund-from" value={from} onChange={(next) => onChangeFrom?.(next)} maxDate={to} placeholder="Select date" className="h-8" />
      </Field>

      <Field className="w-full sm:w-[170px]">
        <FieldLabel htmlFor="fund-to">First payment to</FieldLabel>
        <AdminDatePicker id="fund-to" value={to} onChange={(next) => onChangeTo?.(next)} minDate={from} placeholder="Select date" className="h-8" />
      </Field>

      <Field className="w-full sm:w-[150px]">
        <FieldLabel htmlFor="fund-currency">Currency</FieldLabel>
        <AdminSelect
          id="fund-currency"
          value={currency}
          onChange={(next) => onChangeCurrency?.(next)}
          options={[{ value: "", label: "All Currencies" }, ...currencies.map((code) => ({ value: code, label: code }))]}
          className="h-8 w-full"
        />
      </Field>

      <Field className="w-full sm:w-[220px]">
        <FieldLabel htmlFor="fund-campaigns">Campaign</FieldLabel>
        <MultiSelectFilter
          id="fund-campaigns"
          options={campaigns}
          value={campaignIds}
          onChange={onChangeCampaignIds}
          placeholder="All Campaigns"
        />
      </Field>

      <Field className="w-full sm:w-[220px]">
        <FieldLabel htmlFor="fund-forms">Form</FieldLabel>
        <MultiSelectFilter
          id="fund-forms"
          options={forms}
          value={formIds}
          onChange={onChangeFormIds}
          placeholder="All Forms"
        />
      </Field>

      <Field className="w-full sm:ml-auto sm:w-[230px]">
        <FieldLabel htmlFor="fund-sort">Sort</FieldLabel>
        <AdminSelect
          id="fund-sort"
          value={`${sort}:${order}`}
          onChange={(next) => {
            const [nextSort, nextOrder] = String(next || "").split(":");
            onChangeSort?.(nextSort, nextOrder);
          }}
          options={SORT_OPTIONS}
          className="h-8 w-full"
        />
      </Field>
    </div>
  );
};

export default FundBreakdownFilters;
