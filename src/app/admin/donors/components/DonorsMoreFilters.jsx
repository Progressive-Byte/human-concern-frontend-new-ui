"use client";

import { useState } from "react";
import MoreFiltersPopover, { MORE_FILTER_ROW } from "@/app/admin/components/MoreFiltersPopover";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Input } from "@/components/ui/input";

const RECURRING_OPTIONS = [
  { value: "", label: "All donors" },
  { value: "active", label: "Running plan" },
  { value: "past", label: "Had a plan before" },
  { value: "never", label: "Never" },
];

const LAST_DONATION_OPTIONS = [
  { value: "", label: "Any time" },
  { value: "last30", label: "Last 30 days" },
  { value: "last90", label: "Last 90 days" },
  { value: "over6m", label: "Over 6 months ago" },
  { value: "over1y", label: "Over 1 year ago" },
  { value: "never", label: "Never" },
];

const CUSTOM = "custom";

const TOTAL_PRESETS = [
  { value: "", label: "Any amount", min: "", max: "" },
  { value: "zero", label: "$0", min: "", max: "0" },
  { value: "under100", label: "Under $100", min: "0.01", max: "99.99" },
  { value: "100to999", label: "$100 to $999", min: "100", max: "999.99" },
  { value: "1000plus", label: "$1,000 or more", min: "1000", max: "" },
];

const TOTAL_OPTIONS = [...TOTAL_PRESETS, { value: CUSTOM, label: "Custom amount" }];

const AMOUNT_PATTERN = /^\d{0,9}(\.\d{0,2})?$/;

const TotalDonatedFilter = ({ min, max, onChange }) => {
  const preset = TOTAL_PRESETS.find((item) => item.min === min && item.max === max);
  // Keeps the inputs open while the typed numbers are empty or happen to match a preset.
  const [customOpen, setCustomOpen] = useState(!preset);
  const isCustom = customOpen || !preset;
  const isReversed = min !== "" && max !== "" && Number(min) > Number(max);

  function handleSelect(next) {
    setCustomOpen(next === CUSTOM);
    if (next === CUSTOM) return;
    const chosen = TOTAL_PRESETS.find((item) => item.value === next) || TOTAL_PRESETS[0];
    onChange({ minTotal: chosen.min, maxTotal: chosen.max });
  }

  function handleAmount(key, value) {
    if (AMOUNT_PATTERN.test(value)) onChange({ [key]: value });
  }

  return (
    <>
      <FilterSelectPill
        label="Total donated"
        value={isCustom ? CUSTOM : preset.value}
        onChange={handleSelect}
        options={TOTAL_OPTIONS}
        className={MORE_FILTER_ROW}
      />
      {isCustom ? (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Input
              inputMode="decimal"
              value={min}
              onChange={(event) => handleAmount("minTotal", event.target.value)}
              placeholder="Min $"
              aria-label="Minimum total donated in USD"
              aria-invalid={isReversed}
            />
            <span className="text-sm text-muted-foreground">to</span>
            <Input
              inputMode="decimal"
              value={max}
              onChange={(event) => handleAmount("maxTotal", event.target.value)}
              placeholder="Max $"
              aria-label="Maximum total donated in USD"
              aria-invalid={isReversed}
            />
          </div>
          {isReversed ? <p className="text-xs text-destructive">Min must be smaller than max.</p> : null}
        </div>
      ) : null}
    </>
  );
};

const DonorsMoreFilters = ({ values, onChange }) => {
  const activeCount = [
    values.recurring,
    values.minTotal || values.maxTotal,
    values.lastDonation,
  ].filter(Boolean).length;

  return (
    <MoreFiltersPopover activeCount={activeCount}>
      <FilterSelectPill
        label="Recurring"
        value={values.recurring}
        onChange={(next) => onChange({ recurring: next })}
        options={RECURRING_OPTIONS}
        className={MORE_FILTER_ROW}
      />
      <TotalDonatedFilter min={values.minTotal} max={values.maxTotal} onChange={onChange} />
      <FilterSelectPill
        label="Last donation"
        value={values.lastDonation}
        onChange={(next) => onChange({ lastDonation: next })}
        options={LAST_DONATION_OPTIONS}
        className={MORE_FILTER_ROW}
      />
    </MoreFiltersPopover>
  );
};

export default DonorsMoreFilters;
