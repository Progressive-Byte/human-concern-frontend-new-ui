"use client";

import MoreFiltersPopover, { MORE_FILTER_ROW } from "@/app/admin/components/MoreFiltersPopover";
import { useDesignationFundOptions } from "@/app/admin/components/useDesignationFundOptions";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { SUPPORTED_FORM_CURRENCY_OPTIONS } from "@/utils/currencies";

const CURRENCY_OPTIONS = SUPPORTED_FORM_CURRENCY_OPTIONS.map((item) => ({ value: item.code, label: item.label }));

const SOURCE_FILTER = {
  key: "site",
  label: "Source",
  options: [
    { value: "", label: "All sources" },
    { value: "hcusa", label: "HCUSA site" },
    { value: "human-concern", label: "Human Concern site" },
  ],
};

const toList = (value) => String(value || "").split(",").filter(Boolean);

// The filters that Transactions and Recurring Payments share. `selectFilters` adds the ones that
// only one of them has: [{ key, label, options }].
const FinanceMoreFilters = ({ values, selectFilters = [], onChange }) => {
  const { designationOptions, fundOptions } = useDesignationFundOptions();

  const multiFilters = [
    { key: "causeId", label: "Fund", options: fundOptions, allLabel: "All funds" },
    { key: "designationId", label: "Designation", options: designationOptions, allLabel: "All designations" },
    { key: "currencies", label: "Currency", options: CURRENCY_OPTIONS, allLabel: "All currencies" },
  ];
  const singleFilters = [...selectFilters, SOURCE_FILTER];
  const activeCount = [...multiFilters, ...singleFilters].filter(({ key }) => Boolean(values[key])).length;

  return (
    <MoreFiltersPopover activeCount={activeCount}>
      {multiFilters.map((filter) =>
        filter.options.length ? (
          <FilterMultiSelectPill
            key={filter.key}
            label={filter.label}
            values={toList(values[filter.key])}
            options={filter.options}
            allOptionLabel={filter.allLabel}
            onChange={(next) => onChange?.({ [filter.key]: next.join(",") })}
            className={MORE_FILTER_ROW}
          />
        ) : null
      )}
      {singleFilters.map((filter) => (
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

export default FinanceMoreFilters;
