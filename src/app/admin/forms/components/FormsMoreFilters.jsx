"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { getAdminCauses, getAdminDesignations } from "@/services/admin";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const ZAKAT_OPTIONS = [
  { value: "", label: "All forms" },
  { value: "true", label: "Zakat eligible" },
];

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
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "h-8 gap-1.5 rounded-lg text-xs",
        })}
      >
        <SlidersHorizontal className="size-3.5" />
        More filters
        {activeCount ? (
          <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
            {activeCount}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] max-w-[calc(100vw-2rem)] gap-3 p-4">
        {designationOptions.length || fundOptions.length ? (
          <div className="flex flex-wrap gap-2">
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
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Zakat</Label>
          <AdminSelect
            value={zakat}
            onChange={(next) => onChange?.({ zakat: next })}
            options={ZAKAT_OPTIONS}
            ariaLabel="Zakat"
            className="h-8 w-full text-xs"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default FormsMoreFilters;
