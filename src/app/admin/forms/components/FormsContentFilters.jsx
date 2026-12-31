"use client";

import { useEffect, useState } from "react";
import { getAdminCauses, getAdminDesignations } from "@/services/admin";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";

const ZAKAT_OPTIONS = [
  { value: "", label: "All forms" },
  { value: "true", label: "Eligible" },
];

const toList = (value) => String(value || "").split(",").filter(Boolean);

function toOptions(result) {
  const items = result.status === "fulfilled" ? result.value?.data?.items : null;
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ value: String(item.id || item._id), label: item.name || "—" }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

// Filters on what a form contains: its designations and its funds (called causes in the API).
const FormsContentFilters = ({ designationId, causeId, zakat, onChange }) => {
  const [designationOptions, setDesignationOptions] = useState([]);
  const [fundOptions, setFundOptions] = useState([]);

  // A list that fails to load (for example, no permission to read it) only hides its own filter.
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      getAdminDesignations({ page: "1", limit: "200" }),
      getAdminCauses({ page: "1", limit: "200" }),
    ]).then(([designations, causes]) => {
      if (!alive) return;
      setDesignationOptions(toOptions(designations));
      setFundOptions(toOptions(causes));
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {designationOptions.length ? (
        <FilterMultiSelectPill
          label="Designation"
          values={toList(designationId)}
          options={designationOptions}
          allOptionLabel="All designations"
          onChange={(next) => onChange?.({ designationId: next.join(",") })}
        />
      ) : null}
      {fundOptions.length ? (
        <FilterMultiSelectPill
          label="Fund"
          values={toList(causeId)}
          options={fundOptions}
          allOptionLabel="All funds"
          onChange={(next) => onChange?.({ causeId: next.join(",") })}
        />
      ) : null}
      <FilterSelectPill
        label="Zakat"
        value={zakat}
        onChange={(next) => onChange?.({ zakat: next })}
        options={ZAKAT_OPTIONS}
      />
    </div>
  );
};

export default FormsContentFilters;
