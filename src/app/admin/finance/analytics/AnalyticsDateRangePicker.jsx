"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "last4weeks", label: "Last 4 weeks" },
  { value: "last6months", label: "Last 6 months" },
  { value: "last12months", label: "Last 12 months" },
  { value: "mtd", label: "Month to date" },
  { value: "quarter", label: "Quarter to date" },
  { value: "ytd", label: "Year to date" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

const RANGE_LABELS = {
  today: "Today",
  mtd: "Month to date",
  ytd: "Year to date",
  last7: "Last 7 days",
  last30: "Last 30 days",
  last4weeks: "Last 4 weeks",
  last6months: "Last 6 months",
  last12months: "Last 12 months",
  quarter: "Quarter to date",
  all: "All time",
};

function utcToday() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

function toISODate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function fromISODate(value) {
  const text = String(value || "").trim();
  if (!text) return undefined;
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function useIsMobile(query = "(max-width: 767px)") {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function formatDisplay(value) {
  const date = value instanceof Date ? value : fromISODate(value);
  if (!date || Number.isNaN(date.getTime())) return "";
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${month}/${day}/${date.getUTCFullYear()}`;
}

function presetRange(kind) {
  const today = utcToday();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const day = today.getUTCDate();

  if (kind === "today") return { from: today, to: today };
  if (kind === "last7") return { from: addDays(today, -6), to: today };
  if (kind === "last30") return { from: addDays(today, -29), to: today };
  if (kind === "last4weeks") return { from: addDays(today, -27), to: today };
  if (kind === "last6months") {
    return { from: new Date(Date.UTC(year, month - 6, day)), to: today };
  }
  if (kind === "last12months") {
    return { from: new Date(Date.UTC(year, month - 12, day)), to: today };
  }
  if (kind === "mtd") return { from: new Date(Date.UTC(year, month, 1)), to: today };
  if (kind === "quarter") {
    return { from: new Date(Date.UTC(year, Math.floor(month / 3) * 3, 1)), to: today };
  }
  if (kind === "ytd") return { from: new Date(Date.UTC(year, 0, 1)), to: today };
  if (kind === "all") return { from: undefined, to: today };
  return { from: new Date(Date.UTC(year, month, 1)), to: today };
}

const AnalyticsDateRangePicker = ({ filters, onChange }) => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [draftPreset, setDraftPreset] = useState("mtd");
  const [draftRange, setDraftRange] = useState({ from: undefined, to: undefined });

  const activeKind = String(filters.range || "mtd");
  const triggerLabel =
    activeKind === "custom"
      ? `${formatDisplay(filters.from) || "Start"} – ${formatDisplay(filters.to) || "End"}`
      : RANGE_LABELS[activeKind] || "Month to date";

  function initializeDraft() {
    const kind = activeKind;
    setDraftPreset(kind);
    if (kind === "custom") {
      const fallback = presetRange("mtd");
      setDraftRange({
        from: fromISODate(filters.from) || fallback.from,
        to: fromISODate(filters.to) || fallback.to,
      });
    } else {
      setDraftRange(presetRange(kind));
    }
  }

  function handleOpenChange(next) {
    if (next) initializeDraft();
    setOpen(next);
  }

  function choosePreset(kind) {
    setDraftPreset(kind);
    if (kind === "custom") {
      if (!draftRange.from || !draftRange.to) {
        const fallback = presetRange("mtd");
        setDraftRange(fallback);
      }
      return;
    }
    setDraftRange(presetRange(kind));
  }

  function apply() {
    if (draftPreset === "custom") {
      if (!draftRange.from || !draftRange.to) return;
      onChange({
        range: "custom",
        from: toISODate(draftRange.from),
        to: toISODate(draftRange.to),
      });
    } else {
      onChange({ range: draftPreset, from: "", to: "" });
    }
    setOpen(false);
  }

  const displayFrom =
    draftPreset === "all"
      ? "All time"
      : formatDisplay(draftRange.from) || "Start date";
  const displayTo =
    draftPreset === "all"
      ? formatDisplay(utcToday())
      : formatDisplay(draftRange.to) || "End date";
  const canApply = draftPreset !== "custom" || Boolean(draftRange.from && draftRange.to);
  const calendarSelected = draftPreset === "all" ? undefined : draftRange;
  const defaultMonth =
    draftRange.from instanceof Date ? draftRange.from : utcToday();

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        className="flex h-8 w-fit items-center gap-2 rounded-lg border border-input bg-background px-2.5 text-xs whitespace-nowrap text-foreground shadow-sm transition-[color,box-shadow,background-color] outline-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <span className="text-muted-foreground">Date range</span>
        <span className="font-semibold text-foreground">{triggerLabel}</span>
        <ChevronDown className="size-4 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="hc-mini-scroll max-h-[calc(100dvh-2rem)] w-auto max-w-[calc(100vw-2rem)] overflow-y-auto p-0">
        <div className="flex flex-col md:flex-row">
          <div className="w-full p-2 md:w-44">
            <div className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Date range
            </div>
            <div className="hc-mini-scroll flex gap-1 overflow-x-auto pb-1 md:flex-col md:gap-0.5 md:overflow-visible md:pb-0">
              {PRESETS.map((preset) => {
                const active = draftPreset === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => choosePreset(preset.value)}
                    className={`flex shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-sm transition-colors md:w-full ${
                      active
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                    {active ? <Check className="size-3.5" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3">
            <div className="mb-2 grid grid-cols-2 gap-2">
              <Input
                readOnly
                value={displayFrom}
                aria-label="Start date"
                className="h-8 text-xs"
              />
              <Input
                readOnly
                value={displayTo}
                aria-label="End date"
                className="h-8 text-xs"
              />
            </div>

            <Calendar
              mode="range"
              numberOfMonths={isMobile ? 1 : 2}
              selected={calendarSelected}
              onSelect={(range) => {
                if (!range?.from) return;
                setDraftPreset("custom");
                setDraftRange({ from: range.from, to: range.to });
              }}
              defaultMonth={defaultMonth}
              className="p-0"
            />

            <div className="mt-3 flex justify-end">
              <Button type="button" size="sm" onClick={apply} disabled={!canApply} className="h-7 max-sm:h-8">
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default AnalyticsDateRangePicker;
