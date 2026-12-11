"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import MultiSelectFilter from "./MultiSelectFilter";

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
}) => {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search by cause code or name..."
          aria-label="Search funds"
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="fund-from">First payment from</FieldLabel>
          <AdminDatePicker id="fund-from" value={from} onChange={(next) => onChangeFrom?.(next)} maxDate={to} placeholder="Select date" />
        </Field>

        <Field>
          <FieldLabel htmlFor="fund-to">First payment to</FieldLabel>
          <AdminDatePicker id="fund-to" value={to} onChange={(next) => onChangeTo?.(next)} minDate={from} placeholder="Select date" />
        </Field>

        <Field>
          <FieldLabel htmlFor="fund-currency">Currency</FieldLabel>
          <AdminSelect
            id="fund-currency"
            value={currency}
            onChange={(next) => onChangeCurrency?.(next)}
            options={[{ value: "", label: "All Currencies" }, ...currencies.map((code) => ({ value: code, label: code }))]}
            className="w-full"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="fund-campaigns">Campaign</FieldLabel>
          <MultiSelectFilter
            id="fund-campaigns"
            options={campaigns}
            value={campaignIds}
            onChange={onChangeCampaignIds}
            placeholder="All Campaigns"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="fund-forms">Form</FieldLabel>
          <MultiSelectFilter
            id="fund-forms"
            options={forms}
            value={formIds}
            onChange={onChangeFormIds}
            placeholder="All Forms"
          />
        </Field>
      </div>
    </div>
  );
};

export default FundBreakdownFilters;
