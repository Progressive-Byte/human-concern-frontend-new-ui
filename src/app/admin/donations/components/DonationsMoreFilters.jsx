"use client";

import MoreFiltersPopover, { MORE_FILTER_ROW } from "@/app/admin/components/MoreFiltersPopover";
import { useDesignationFundOptions } from "@/app/admin/components/useDesignationFundOptions";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { SUPPORTED_FORM_CURRENCY_OPTIONS } from "@/utils/currencies";

const SELECT_FILTERS = [
  {
    key: "paymentType",
    label: "Payment type",
    options: [
      { value: "", label: "All types" },
      { value: "one_time", label: "One-time" },
      { value: "recurring", label: "Recurring" },
    ],
  },
  {
    key: "provider",
    label: "Provider",
    options: [
      { value: "", label: "All providers" },
      { value: "stripe", label: "Stripe" },
      { value: "paypal", label: "PayPal" },
      { value: "bank_transfer", label: "Bank transfer" },
    ],
  },
  {
    key: "site",
    label: "Source",
    options: [
      { value: "", label: "All sources" },
      { value: "hcusa", label: "HCUSA site" },
      { value: "human-concern", label: "Human Concern site" },
    ],
  },
];

const CURRENCY_OPTIONS = SUPPORTED_FORM_CURRENCY_OPTIONS.map((item) => ({ value: item.code, label: item.label }));

const FILTER_KEYS = ["causeId", "designationId", "currencies", ...SELECT_FILTERS.map((filter) => filter.key)];

const toList = (value) => String(value || "").split(",").filter(Boolean);

const DonationsMoreFilters = ({ values, onChange }) => {
  const { designationOptions, fundOptions } = useDesignationFundOptions();

  return (
    <MoreFiltersPopover activeCount={FILTER_KEYS.filter((key) => Boolean(values[key])).length}>
      {fundOptions.length ? (
        <FilterMultiSelectPill
          label="Fund"
          values={toList(values.causeId)}
          options={fundOptions}
          allOptionLabel="All funds"
          onChange={(next) => onChange?.({ causeId: next.join(",") })}
          className={MORE_FILTER_ROW}
        />
      ) : null}
      {designationOptions.length ? (
        <FilterMultiSelectPill
          label="Designation"
          values={toList(values.designationId)}
          options={designationOptions}
          allOptionLabel="All designations"
          onChange={(next) => onChange?.({ designationId: next.join(",") })}
          className={MORE_FILTER_ROW}
        />
      ) : null}
      <FilterMultiSelectPill
        label="Currency"
        values={toList(values.currencies)}
        options={CURRENCY_OPTIONS}
        allOptionLabel="All currencies"
        onChange={(next) => onChange?.({ currencies: next.join(",") })}
        className={MORE_FILTER_ROW}
      />
      {SELECT_FILTERS.map((filter) => (
        <FilterSelectPill
          key={filter.key}
          label={filter.label}
          value={values[filter.key]}
          onChange={(next) => onChange?.({ [filter.key]: next })}
          options={filter.options}
          className={MORE_FILTER_ROW}
        />
      ))}
    </MoreFiltersPopover>
  );
};

export default DonationsMoreFilters;
