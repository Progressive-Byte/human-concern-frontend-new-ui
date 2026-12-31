"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const ZAKAT_OPTIONS = [
  { value: "", label: "All campaigns" },
  { value: "true", label: "Zakat eligible" },
];

const FORM_KIND_OPTIONS = [
  { value: "", label: "All types" },
  { value: "simple", label: "Simple" },
  { value: "complex", label: "Complex" },
];

const GOAL_OPTIONS = [
  { value: "", label: "Any goal" },
  { value: "none", label: "No goal" },
  { value: "in_progress", label: "In progress" },
  { value: "reached", label: "Reached" },
];

const MORE_KEYS = ["zakat", "formKind", "goal", "createdFrom", "createdTo"];
// On a phone these two are inside this popover. On a wider screen they sit in the filter row.
const PILL_KEYS = ["designationId", "causeId"];
const ALL_KEYS = [...PILL_KEYS, ...MORE_KEYS];

const toList = (value) => String(value || "").split(",").filter(Boolean);

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function CountBadge({ count, className }) {
  if (!count) return null;
  return (
    <span className={`ml-0.5 rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground ${className}`}>
      {count}
    </span>
  );
}

const CampaignsMoreFilters = ({ filters, designationOptions, causeOptions, onChange }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});

  const countActive = (keys) => keys.filter((key) => Boolean(filters[key])).length;
  const setKey = (key) => (value) => setDraft((prev) => ({ ...prev, [key]: value || "" }));

  function handleOpenChange(next) {
    if (next) setDraft(Object.fromEntries(ALL_KEYS.map((key) => [key, filters[key] || ""])));
    setOpen(next);
  }

  function apply() {
    onChange?.(draft);
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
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
        <CountBadge count={countActive(ALL_KEYS)} className="sm:hidden" />
        <CountBadge count={countActive(MORE_KEYS)} className="hidden sm:inline" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[360px] max-w-[calc(100vw-2rem)] gap-0 p-0">
        <div className="hc-mini-scroll max-h-[65vh] space-y-4 overflow-y-auto p-4">
          {designationOptions.length || causeOptions.length ? (
            <div className="flex flex-wrap gap-2 sm:hidden">
              {designationOptions.length ? (
                <FilterMultiSelectPill
                  label="Designation"
                  values={toList(draft.designationId)}
                  options={designationOptions}
                  allOptionLabel="All designations"
                  onChange={(next) => setKey("designationId")(next.join(","))}
                />
              ) : null}
              {causeOptions.length ? (
                <FilterMultiSelectPill
                  label="Cause"
                  values={toList(draft.causeId)}
                  options={causeOptions}
                  allOptionLabel="All causes"
                  onChange={(next) => setKey("causeId")(next.join(","))}
                />
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Zakat">
              <AdminSelect
                value={draft.zakat}
                onChange={setKey("zakat")}
                options={ZAKAT_OPTIONS}
                ariaLabel="Zakat"
                className="h-8 w-full text-xs"
              />
            </Field>
            <Field label="Form type">
              <AdminSelect
                value={draft.formKind}
                onChange={setKey("formKind")}
                options={FORM_KIND_OPTIONS}
                ariaLabel="Form type"
                className="h-8 w-full text-xs"
              />
            </Field>
          </div>

          <Field label="Goal">
            <AdminSelect
              value={draft.goal}
              onChange={setKey("goal")}
              options={GOAL_OPTIONS}
              ariaLabel="Goal"
              className="h-8 w-full text-xs"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Created from">
              <AdminDatePicker
                value={draft.createdFrom}
                onChange={setKey("createdFrom")}
                maxDate={draft.createdTo}
                placeholder="Any date"
                ariaLabel="Created from"
                className="h-8 text-xs"
              />
            </Field>
            <Field label="Created to">
              <AdminDatePicker
                value={draft.createdTo}
                onChange={setKey("createdTo")}
                minDate={draft.createdFrom}
                placeholder="Any date"
                ariaLabel="Created to"
                className="h-8 text-xs"
              />
            </Field>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5">
          {/* Clears only what this screen size shows here, so a phone also clears the two lists. */}
          <button
            type="button"
            onClick={() => setDraft(Object.fromEntries(ALL_KEYS.map((key) => [key, ""])))}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground sm:hidden"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) => ({ ...prev, ...Object.fromEntries(MORE_KEYS.map((key) => [key, ""])) }))
            }
            className="hidden text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline"
          >
            Clear
          </button>
          <Button type="button" size="sm" onClick={apply} className="h-7 px-3 text-xs max-sm:h-8">
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default CampaignsMoreFilters;
