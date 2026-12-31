"use client";

import MoreFiltersPopover, { MORE_FILTER_ROW } from "@/app/admin/components/MoreFiltersPopover";
import { useDesignationFundOptions } from "@/app/admin/components/useDesignationFundOptions";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";

const ZAKAT_OPTIONS = [
  { value: "", label: "All forms" },
  { value: "true", label: "Eligible only" },
];

const toList = (value) => String(value || "").split(",").filter(Boolean);

const FormsMoreFilters = ({ designationId, causeId, zakat, onChange }) => {
  const { designationOptions, fundOptions } = useDesignationFundOptions();

  return (
    <MoreFiltersPopover activeCount={[designationId, causeId, zakat].filter(Boolean).length}>
      {designationOptions.length ? (
        <FilterMultiSelectPill
          label="Designation"
          values={toList(designationId)}
          options={designationOptions}
          allOptionLabel="All designations"
          onChange={(next) => onChange?.({ designationId: next.join(",") })}
          className={MORE_FILTER_ROW}
        />
      ) : null}
      {fundOptions.length ? (
        <FilterMultiSelectPill
          label="Fund"
          values={toList(causeId)}
          options={fundOptions}
          allOptionLabel="All funds"
          onChange={(next) => onChange?.({ causeId: next.join(",") })}
          className={MORE_FILTER_ROW}
        />
      ) : null}
      <FilterSelectPill
        label="Zakat"
        value={zakat}
        onChange={(next) => onChange?.({ zakat: next })}
        options={ZAKAT_OPTIONS}
        className={MORE_FILTER_ROW}
      />
    </MoreFiltersPopover>
  );
};

export default FormsMoreFilters;
