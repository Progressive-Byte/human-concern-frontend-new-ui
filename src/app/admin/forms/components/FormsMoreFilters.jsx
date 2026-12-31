"use client";

import { useEffect, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { getAdminCauses, getAdminDesignations } from "@/services/admin";
import { filterTriggerClass } from "@/app/admin/components/filterTriggerClass";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const ZAKAT_OPTIONS = [
  { value: "", label: "All forms" },
  { value: "true", label: "Eligible only" },
];

// Fills the row and pushes the arrow to the right edge.
const FULL_WIDTH = "w-full justify-start [&>*:last-child]:ml-auto";

const toList = (value) => String(value || "").split(",").filter(Boolean);

function toOptions(result) {
  const items = result.status === "fulfilled" ? result.value?.data?.items : null;
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ value: String(item.id || item._id), label: item.name || "—" }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

const FormsMoreFilters = ({ designationId, causeId, zakat, onChange }) => {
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

  const activeCount = [designationId, causeId, zakat].filter(Boolean).length;

  return (
    <Popover>
      <PopoverTrigger
        type="button"
        className={filterTriggerClass}
      >
        <SlidersHorizontal className="size-4 text-muted-foreground" />
        More filters
        {activeCount ? (
          <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
            {activeCount}
          </span>
        ) : null}
        <ChevronDown className="size-4 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[280px] max-w-[calc(100vw-2rem)] gap-2">
        {designationOptions.length ? (
          <FilterMultiSelectPill
            label="Designation"
            values={toList(designationId)}
            options={designationOptions}
            allOptionLabel="All designations"
            onChange={(next) => onChange?.({ designationId: next.join(",") })}
            className={FULL_WIDTH}
          />
        ) : null}
        {fundOptions.length ? (
          <FilterMultiSelectPill
            label="Fund"
            values={toList(causeId)}
            options={fundOptions}
            allOptionLabel="All funds"
            onChange={(next) => onChange?.({ causeId: next.join(",") })}
            className={FULL_WIDTH}
          />
        ) : null}
        <FilterSelectPill
          label="Zakat"
          value={zakat}
          onChange={(next) => onChange?.({ zakat: next })}
          options={ZAKAT_OPTIONS}
          className={FULL_WIDTH}
        />
      </PopoverContent>
    </Popover>
  );
};

export default FormsMoreFilters;
