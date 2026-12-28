"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarIcon, Trash2, X } from "lucide-react";
import FieldError from "../FieldError";
import MiniCalendar from "./MiniCalendar";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { WEEKDAYS, recurringFrequencyHint } from "@/utils/recurringFrequency";
import { DependentBlock, InfoHint, SettingsGroup, SettingsRow, SettingsRows, ToggleClickArea } from "../builder/SettingsBlocks";

const FREQ_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Annually" },
  { value: "custom", label: "Custom" },
];

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

function utcTodayDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function parseDateInput(value) {
  const s = String(value || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function firstWeekdayOnOrAfter(base, weekday) {
  const d = new Date(base);
  const diff = (Number(weekday) - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

// The first payment date for a quick-added preset.
function quickStartDate(frequency, { weekday, month, campaignStartDate } = {}) {
  const today = utcTodayDate();
  const campaignStart = parseDateInput(campaignStartDate);
  const base = campaignStart && campaignStart >= today ? campaignStart : today;

  if (frequency === "weekly") return firstWeekdayOnOrAfter(base, weekday);

  if (frequency === "monthly") {
    const year = campaignStart ? campaignStart.getUTCFullYear() : today.getUTCFullYear();
    let candidate = new Date(Date.UTC(year, Number(month) - 1, 1));
    while (candidate < today) {
      candidate = new Date(Date.UTC(candidate.getUTCFullYear() + 1, candidate.getUTCMonth(), 1));
    }
    return candidate;
  }

  if (frequency === "yearly") {
    const seed = campaignStart || today;
    let candidate = new Date(Date.UTC(seed.getUTCFullYear(), seed.getUTCMonth(), seed.getUTCDate()));
    while (candidate < today) {
      candidate = new Date(Date.UTC(candidate.getUTCFullYear() + 1, candidate.getUTCMonth(), candidate.getUTCDate()));
    }
    return candidate;
  }

  return base;
}

function quickEndDate(start, campaignEndDate) {
  const formEnd = parseDateInput(campaignEndDate);
  if (formEnd && formEnd > start) return formEnd;
  // No form end date: the preset is open-ended and runs until cancelled.
  return null;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function formatPresetDate(date) {
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function formatPresetDayMonth(date) {
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function PresetIcon({ name }) {
  const common = {
    className: "h-4 w-4",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  if (name === "daily") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  if (name === "weekly") {
    return (
      <svg {...common}>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M3 10h18" />
        <path d="M7 14h.01M12 14h.01M17 14h.01M7 18h.01M12 18h.01" />
      </svg>
    );
  }
  if (name === "monthly") {
    return (
      <svg {...common}>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4M16 2v4M3 10h18" />
      </svg>
    );
  }
  if (name === "annually") {
    return (
      <svg {...common}>
        <path d="M21 12a9 9 0 1 1-3-6.7" />
        <path d="M21 3v6h-6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="8" cy="6" r="2" />
      <circle cx="16" cy="12" r="2" />
      <circle cx="10" cy="18" r="2" />
    </svg>
  );
}


function toDateInputValue(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  const t = Date.parse(s);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  const yyyy = String(d.getUTCFullYear());
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function ScheduleTypeSwitch({ value, onChange, disabled }) {
  const v = String(value || "date_range");
  return (
    <div className="flex gap-2">
      {[
        { key: "date_range", label: "Date range" },
        { key: "specific_dates", label: "Specific dates" },
      ].map((opt) => (
        <Button
          key={opt.key}
          type="button"
          variant={v === opt.key ? "secondary" : "outline"}
          onClick={() => onChange?.(opt.key)}
          disabled={disabled}
          className="flex-1"
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}

function DatePickerField({ label, value, placeholder = "Select date", disabled, error, onClear, open, onOpenChange, calendarProps, required = false }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="min-h-9 leading-snug">{label}{required ? <span className="text-destructive"> *</span> : null}</Label>
      <div className="flex items-center gap-2">
        <Popover open={open} onOpenChange={onOpenChange}>
          <PopoverTrigger
            type="button"
            disabled={disabled}
            className={buttonVariants({ variant: "outline", className: "w-full justify-start gap-2 font-normal" })}
          >
            <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className={`truncate ${value ? "text-foreground" : "text-muted-foreground"}`}>
              {value || placeholder}
            </span>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-2">
            <MiniCalendar {...calendarProps} />
          </PopoverContent>
        </Popover>
        {value && typeof onClear === "function" && !disabled ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onClear}
            aria-label={`Clear ${label}`}
            title="Clear date"
            className="shrink-0"
          >
            <X />
          </Button>
        ) : null}
      </div>
      <FieldError message={error} />
    </div>
  );
}

function campaignWindowLabel(campaignStartDate, campaignEndDate) {
  if (!campaignStartDate && !campaignEndDate) return "";
  return `Dates must fall within the campaign window: ${campaignStartDate || "—"} → ${campaignEndDate || "ongoing"}.`;
}

function dayOfWeekFromInput(value) {
  const s = String(value || "").trim();
  if (!s) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d.getUTCDay();
}

function DateRangeEditor({ value, onChange, disabled, errors, campaignStartDate, campaignEndDate, showFrequencyControls = true }) {
  const v = value && typeof value === "object" ? value : {};
  const startDate = toDateInputValue(v.startDate);
  const endDate = toDateInputValue(v.endDate);
  const frequencyRaw = String(v.frequency || "daily");
  const intervalValue = v.intervalValue === null || v.intervalValue === undefined ? "" : String(v.intervalValue);
  const frequency = useMemo(() => {
    const hasInterval = intervalValue !== "" && Number(intervalValue) > 1;
    if (frequencyRaw === "daily" && hasInterval) return "custom";
    return frequencyRaw;
  }, [frequencyRaw, intervalValue]);

  function setField(patch) {
    onChange?.({ ...(v || {}), ...(patch || {}) });
  }

  const showInterval = showFrequencyControls && String(frequency) === "custom";
  const showWeekDays = showFrequencyControls && String(frequency) === "weekly";
  const days = Array.isArray(v.daysOfWeek) ? v.daysOfWeek : [];

  function toggleDay(day) {
    // A preset runs on exactly one weekday; clicking a day replaces the previous one.
    setField({ daysOfWeek: [day] });
  }

  const [openPicker, setOpenPicker] = useState(null); // "start" | "end" | null

  function setStart(next) {
    setField({ startDate: next });
    setOpenPicker(null);
  }

  function setEnd(next) {
    setField({ endDate: next });
    setOpenPicker(null);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <DatePickerField
          label="Start Date"
          required
          value={startDate}
          open={openPicker === "start"}
          onOpenChange={(next) => setOpenPicker(next ? "start" : null)}
          disabled={disabled}
          error={errors?.startDate}
          onClear={startDate ? () => { setField({ startDate: "" }); setOpenPicker(null); } : undefined}
          calendarProps={{
            selectedDates: startDate ? [startDate] : [],
            onToggleDate: setStart,
            minDate: campaignStartDate,
            maxDate: campaignEndDate,
            defaultMonth: startDate || campaignStartDate,
          }}
        />

        <DatePickerField
          label="End Date (optional)"
          placeholder="Runs until cancelled"
          value={endDate}
          open={openPicker === "end"}
          onOpenChange={(next) => setOpenPicker(next ? "end" : null)}
          disabled={disabled}
          error={errors?.endDate}
          onClear={endDate ? () => { setField({ endDate: "" }); setOpenPicker(null); } : undefined}
          calendarProps={{
            selectedDates: endDate ? [endDate] : [],
            onToggleDate: setEnd,
            minDate: campaignStartDate,
            maxDate: campaignEndDate,
            defaultMonth: endDate || campaignStartDate,
          }}
        />
      </div>

      {campaignWindowLabel(campaignStartDate, campaignEndDate) ? (
        <div className="text-xs text-muted-foreground">{campaignWindowLabel(campaignStartDate, campaignEndDate)}</div>
      ) : null}

      {showFrequencyControls ? (
        <div className={showInterval ? "" : "md:col-span-2"}>
          <div className="space-y-1.5">
            <Label>Frequency <span className="text-destructive">*</span></Label>
            <AdminSelect
              value={frequency}
              onChange={(next) => {
                if (next === "custom") {
                  setField({ frequency: "custom" });
                } else if (next === "weekly") {
                  const wd = dayOfWeekFromInput(startDate);
                  setField({
                    frequency: "weekly",
                    intervalValue: "",
                    ...(days.length || wd === null ? {} : { daysOfWeek: [wd] }),
                  });
                } else {
                  setField({ frequency: next, intervalValue: "" });
                }
              }}
              options={FREQ_OPTIONS}
              disabled={disabled}
              className="w-full"
            />
            <FieldError message={errors?.frequency} />
          </div>
        </div>
      ) : null}

      {showInterval ? (
        <div className="space-y-1.5">
          <Label>Interval (days) <span className="text-destructive">*</span></Label>
          <Input
            value={intervalValue}
            onChange={(e) => setField({ intervalValue: e.target.value })}
            inputMode="numeric"
            placeholder="5"
            disabled={disabled}
          />
          <FieldError message={errors?.intervalValue} />
        </div>
      ) : null}

      {showWeekDays ? (
        <div>
          <div className="mb-2 text-sm font-semibold text-foreground">
            Day of the week <span className="text-destructive">*</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((w) => {
              const active = days.includes(w.value);
              return (
                <Button
                  key={w.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => toggleDay(w.value)}
                  disabled={disabled}
                >
                  {w.label}
                </Button>
              );
            })}
          </div>
          <FieldError message={errors?.daysOfWeek} />
        </div>
      ) : null}

      {showFrequencyControls && recurringFrequencyHint({ frequency, interval: intervalValue, daysOfWeek: days }) ? (
        <div className="text-xs text-muted-foreground">
          {recurringFrequencyHint({ frequency, interval: intervalValue, daysOfWeek: days })}
        </div>
      ) : null}
    </div>
  );
}

function SpecificDatesEditor({ value, onChange, disabled, errors, campaignStartDate, campaignEndDate }) {
  const v = value && typeof value === "object" ? value : {};
  const dates = Array.isArray(v.dates) ? v.dates.map(toDateInputValue).filter(Boolean) : [];
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  function toggleDate(dateStr) {
    const d = String(dateStr || "").trim();
    if (!d) return;
    const isSelected = dates.includes(d);
    const next = isSelected ? dates.filter((x) => x !== d) : [...dates, d];
    onChange?.({ ...(v || {}), dates: next.sort() });
  }

  function removeDate(dateStr) {
    const next = dates.filter((d) => d !== dateStr);
    onChange?.({ ...(v || {}), dates: next });
  }

  const visibleDates = showAll ? dates : dates.slice(0, 6);
  const hiddenCount = Math.max(0, dates.length - visibleDates.length);

  return (
    <div className="space-y-2">
      <DatePickerField
        label="Dates"
        required
        value={dates.length ? `${dates.length} selected` : ""}
        placeholder="Select dates"
        open={open}
        onOpenChange={setOpen}
        disabled={disabled}
        error={errors?.dates}
        onClear={dates.length ? () => { onChange?.({ ...v, dates: [] }); setOpen(false); } : undefined}
        calendarProps={{
          selectedDates: dates,
          onToggleDate: toggleDate,
          minDate: campaignStartDate,
          maxDate: campaignEndDate,
          defaultMonth: dates[0] || campaignStartDate,
        }}
      />

      {campaignWindowLabel(campaignStartDate, campaignEndDate) ? (
        <div className="text-xs text-muted-foreground">{campaignWindowLabel(campaignStartDate, campaignEndDate)}</div>
      ) : null}

      {dates.length ? (
        <div className="flex flex-wrap gap-2">
          {visibleDates.map((d) => (
            <Badge key={d} variant="outline" className="gap-1.5">
              {d}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => removeDate(d)}
                disabled={disabled}
                aria-label="Remove date"
                className="-mr-1"
              >
                <X />
              </Button>
            </Badge>
          ))}
          {hiddenCount > 0 ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowAll(true)}>
              +{hiddenCount} more
            </Button>
          ) : null}
          {showAll && dates.length > 6 ? (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowAll(false)}>
              Show less
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
          No dates selected.
        </div>
      )}
    </div>
  );
}

function PresetCard({ value, onChange, onRemove, onSetDefault, disabled, errors, campaignStartDate, campaignEndDate, open, onToggle, innerRef, embedded = false }) {
  const v = value && typeof value === "object" ? value : {};
  const scheduleType = String(v.scheduleType || "date_range");
  const isQuickPreset = v.uiMode === "quick";
  const config = v.scheduleConfig && typeof v.scheduleConfig === "object" ? v.scheduleConfig : {};
  const cardErrors = errors && typeof errors === "object" ? errors : {};
  const endDateKey = String(config.endDate || "").slice(0, 10);
  const isExpired = Boolean(endDateKey && endDateKey < todayKey());
  const quickType = String(v.quickType || config.frequency || "").trim();
  const isDailyPreset = isQuickPreset && quickType === "daily";
  const isWeeklyPreset = isQuickPreset && quickType === "weekly";
  const isMonthlyPreset = isQuickPreset && quickType === "monthly";
  const isYearlyPreset = isQuickPreset && quickType === "yearly";
  const quickStart = parseDateInput(config.startDate) || quickStartDate(quickType, { campaignStartDate });
  const quickEnd = parseDateInput(config.endDate);
  const weeklyDayValue =
    Array.isArray(config.daysOfWeek) && config.daysOfWeek.length
      ? Number(config.daysOfWeek[0])
      : null;
  const weeklyDayLabel = WEEKDAYS.find((w) => w.value === weeklyDayValue)?.label;
  const monthlyValue = quickStart ? quickStart.getUTCMonth() + 1 : null;
  const campaignEndParsed = parseDateInput(campaignEndDate);
  const isAfterCampaignEnd = (date) => Boolean(campaignEndParsed && date > campaignEndParsed);
  const frequencyLabel = FREQ_OPTIONS.find((item) => item.value === String(config.frequency || ""))?.label || "Custom";
  const summary = scheduleType === "specific_dates"
    ? `Specific dates · ${Array.isArray(config.dates) ? config.dates.length : 0} date(s)`
    : `Date range · ${frequencyLabel}`;

  function setField(patch) {
    onChange?.({ ...(v || {}), ...(patch || {}) });
  }

  function setConfig(nextConfig) {
    setField({ scheduleConfig: nextConfig });
  }

  function setWeeklyDay(dayValue) {
    const start = quickStartDate("weekly", { weekday: dayValue, campaignStartDate });
    if (isAfterCampaignEnd(start)) return;
    const end = quickEndDate(start, campaignEndDate);
    const dayLabel = WEEKDAYS.find((w) => w.value === Number(dayValue))?.label || "Day";
    const currentName = String(v.name || "").trim();
    setField({
      name:
        !currentName || currentName.startsWith("Weekly – ")
          ? `Weekly – ${dayLabel}`
          : v.name,
      scheduleConfig: {
        ...config,
        daysOfWeek: [Number(dayValue)],
        startDate: start.toISOString(),
        endDate: end ? end.toISOString() : undefined,
      },
    });
  }

  function setMonthlyStartMonth(monthValue) {
    const start = quickStartDate("monthly", { month: monthValue, campaignStartDate });
    if (isAfterCampaignEnd(start)) return;
    const end = quickEndDate(start, campaignEndDate);
    const monthLabel = MONTHS.find((m) => m.value === Number(monthValue))?.label || "Month";
    const currentName = String(v.name || "").trim();
    setField({
      name:
        !currentName || currentName.startsWith("Monthly – ")
          ? `Monthly – ${monthLabel}`
          : v.name,
      scheduleConfig: {
        ...config,
        startDate: start.toISOString(),
        endDate: end ? end.toISOString() : undefined,
      },
    });
  }

  return (
    <Card ref={innerRef} className={`gap-0 overflow-hidden p-0 ${embedded ? "rounded-none bg-transparent ring-0" : "rounded-lg"}`}>
      {!embedded ? (
      <div className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-muted/40">
        <Button
          type="button"
          variant="ghost"
          onClick={onToggle}
          aria-expanded={Boolean(open)}
          className="h-auto min-w-0 flex-1 flex-col items-start gap-1 whitespace-normal px-0 py-0 text-left hover:bg-transparent"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {String(v.name || "").trim() || "Untitled preset"}
            </span>
            {v.isDefault ? <Badge variant="secondary">Default</Badge> : null}
            {!v.enabled ? (
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">Disabled</Badge>
            ) : null}
            {isExpired ? (
              <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">Expired</Badge>
            ) : null}
            {Object.keys(cardErrors).length ? (
              <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">Needs attention</Badge>
            ) : null}
          </div>
          <div className="truncate text-xs font-normal text-muted-foreground">{summary}</div>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToggle}
          disabled={disabled}
          className="min-h-11 shrink-0 sm:min-h-9"
        >
          {open ? "Close" : "Edit"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onRemove}
          disabled={disabled}
          aria-label="Remove preset"
          className="size-11 shrink-0 text-muted-foreground hover:text-destructive lg:size-8"
        >
          <Trash2 />
        </Button>
      </div>

      ) : null}

      {embedded || open ? (
        <div className={embedded ? "" : "border-t p-4"}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="space-y-1.5 md:col-span-2">
                <Label>Name <span className="text-destructive">*</span></Label>
                <Input
                  value={String(v.name ?? "")}
                  onChange={(e) => setField({ name: e.target.value })}
                  placeholder="Every week"
                  disabled={disabled}
                />
                <FieldError message={cardErrors.name} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label>Display order</Label>
                  <InfoHint
                    text="Lower numbers appear first in the donor's list."
                    label="About display order"
                  />
                </div>
                <Input
                  value={v.sortOrder === null || v.sortOrder === undefined ? "" : String(v.sortOrder)}
                  onChange={(e) => setField({ sortOrder: e.target.value })}
                  inputMode="numeric"
                  placeholder="10"
                  disabled={disabled}
                />
                <FieldError message={cardErrors.sortOrder} />
              </div>
            </div>

            {!isQuickPreset ? (
              <div className="space-y-1.5">
                <div className="text-sm font-medium text-foreground">Schedule Type</div>
                <ScheduleTypeSwitch
                  value={scheduleType}
                  onChange={(nextType) => {
                    const next = String(nextType || "date_range");
                    if (next === scheduleType) return;
                    setField({ scheduleType: next, scheduleConfig: {} });
                  }}
                  disabled={disabled}
                />
                <FieldError message={cardErrors.scheduleType} />
              </div>
            ) : null}

            {isDailyPreset && scheduleType === "date_range" ? (
              <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                Runs daily from{" "}
                <span className="font-medium text-foreground">{formatPresetDate(quickStart)}</span> until{" "}
                {quickEnd ? (
                  <span className="font-medium text-foreground">{formatPresetDate(quickEnd)}</span>
                ) : (
                  "cancelled"
                )}
                .
              </div>
            ) : isWeeklyPreset && scheduleType === "date_range" ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                  Runs {weeklyDayLabel ? "every" : "weekly"}{" "}
                  {weeklyDayLabel ? (
                    <span className="font-medium text-foreground">{weeklyDayLabel}</span>
                  ) : null}{" "}
                  from <span className="font-medium text-foreground">{formatPresetDate(quickStart)}</span> until{" "}
                  {quickEnd ? (
                    <span className="font-medium text-foreground">{formatPresetDate(quickEnd)}</span>
                  ) : (
                    "cancelled"
                  )}
                  .
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-medium text-muted-foreground">Day of the week</div>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((w) => {
                      const start = quickStartDate("weekly", { weekday: w.value, campaignStartDate });
                      const blocked = disabled || isAfterCampaignEnd(start);
                      return (
                        <Button
                          key={w.value}
                          type="button"
                          size="sm"
                          variant={weeklyDayValue === w.value ? "default" : "outline"}
                          onClick={() => setWeeklyDay(w.value)}
                          disabled={blocked}
                        >
                          {w.label}
                        </Button>
                      );
                    })}
                  </div>
                  <FieldError message={cardErrors.scheduleConfig?.daysOfWeek} />
                </div>
              </div>
            ) : isMonthlyPreset && scheduleType === "date_range" ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                  Runs monthly from{" "}
                  <span className="font-medium text-foreground">{formatPresetDate(quickStart)}</span> until{" "}
                  {quickEnd ? (
                    <span className="font-medium text-foreground">{formatPresetDate(quickEnd)}</span>
                  ) : (
                    "cancelled"
                  )}
                  .
                </div>
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    Starting month
                    <InfoHint
                      text="Starts on the 1st of that month and moves to next year if that date has already passed."
                      label="About monthly preset start"
                      as="span"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MONTHS.map((m) => {
                      const start = quickStartDate("monthly", { month: m.value, campaignStartDate });
                      const blocked = disabled || isAfterCampaignEnd(start);
                      return (
                        <Button
                          key={m.value}
                          type="button"
                          size="sm"
                          variant={monthlyValue === m.value ? "default" : "outline"}
                          onClick={() => setMonthlyStartMonth(m.value)}
                          disabled={blocked}
                          title={m.label}
                        >
                          {m.label.slice(0, 3)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : isYearlyPreset && scheduleType === "date_range" ? (
              <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground">
                Runs once a year on{" "}
                <span className="font-medium text-foreground">{formatPresetDayMonth(quickStart)}</span> from{" "}
                <span className="font-medium text-foreground">{formatPresetDate(quickStart)}</span> until{" "}
                {quickEnd ? (
                  <span className="font-medium text-foreground">{formatPresetDate(quickEnd)}</span>
                ) : (
                  "cancelled"
                )}
                .
              </div>
            ) : scheduleType === "date_range" ? (
              <DateRangeEditor
                value={config}
                onChange={setConfig}
                disabled={disabled}
                errors={cardErrors.scheduleConfig}
                campaignStartDate={campaignStartDate}
                campaignEndDate={campaignEndDate}
                showFrequencyControls={!isQuickPreset}
              />
            ) : (
              <SpecificDatesEditor
                value={config}
                onChange={setConfig}
                disabled={disabled}
                errors={cardErrors.scheduleConfig}
                campaignStartDate={campaignStartDate}
                campaignEndDate={campaignEndDate}
              />
            )}

            {isExpired ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                All dates in this preset are in the past.{" "}
                {v.allowMissedMakeUp
                  ? "Donors can only use it by paying the missed dates."
                  : "It is hidden from donors until make-up is enabled."}
              </div>
            ) : null}

            <ToggleClickArea
              disabled={disabled}
              className="flex h-11 items-center justify-between gap-4 rounded-lg border border-border bg-background px-3"
            >
              <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                Allow make-up for missed dates
                <InfoHint
                  text="Let donors who start mid-period also pay the preset dates that already passed"
                  label="About make-up dates"
                />
              </div>
              <Switch
                checked={Boolean(v.allowMissedMakeUp)}
                onCheckedChange={disabled ? () => {} : (next) => setField({ allowMissedMakeUp: Boolean(next) })}
                disabled={disabled}
              />
            </ToggleClickArea>

            <div className={`grid grid-cols-1 gap-3 ${embedded ? "" : "md:grid-cols-2"}`}>
              {!embedded ? (
                <ToggleClickArea
                  disabled={disabled}
                  className="flex h-11 items-center justify-between gap-4 rounded-lg border border-border bg-background px-3"
                >
                  <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    Enabled
                    <InfoHint text="Show this preset to donors" label="About enabled" />
                  </div>
                  <Switch
                    checked={Boolean(v.enabled)}
                    onCheckedChange={disabled ? () => {} : (next) => setField({ enabled: Boolean(next) })}
                    disabled={disabled}
                  />
                </ToggleClickArea>
              ) : null}

              <div className="flex h-11 items-center rounded-lg border border-border bg-background px-3">
                <RadioGroup
                  value={v.isDefault ? "default" : ""}
                  onValueChange={() => onSetDefault?.()}
                  disabled={disabled}
                  className="flex items-center gap-2"
                >
                  <RadioGroupItem value="default" id={`preset-default-${String(v.id || "")}`} disabled={disabled} />
                  <Label
                    htmlFor={`preset-default-${String(v.id || "")}`}
                    className={v.isDefault ? "font-semibold" : "text-muted-foreground"}
                  >
                    Use as default
                  </Label>
                </RadioGroup>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

const RecurringPresetsEditor = ({
  allowRecurringDonations,
  onChangeAllowRecurringDonations,
  allowRecurringSplit = true,
  onChangeAllowRecurringSplit,
  allowFlexibleRecurringSchedule = true,
  onChangeAllowFlexibleRecurringSchedule,
  allowCustomRecurringSchedule = true,
  onChangeAllowCustomRecurringSchedule,
  value = [],
  onChange,
  disabled,
  errors,
  allowError,
  sectionError = "",
  campaignStartDate,
  campaignEndDate,
  hideTitle = false,
}) => {
  const presets = Array.isArray(value) ? value : [];
  const [openIndex, setOpenIndex] = useState(null);
  const cardRefs = useRef({});

  function setPreset(idx, patch) {
    onChange?.(presets.map((p, i) => (i === idx ? { ...(p || {}), ...(patch || {}) } : p)));
  }

  function setDefault(idx) {
    onChange?.(presets.map((p, i) => ({ ...(p || {}), isDefault: i === idx })));
  }

  function removePreset(idx) {
    const next = presets.filter((_, i) => i !== idx);
    // Keep exactly one default when presets remain — move it to the first row if the
    // defaulted row was the one removed.
    if (next.length && !next.some((p) => Boolean(p?.isDefault))) {
      next[0] = { ...(next[0] || {}), isDefault: true };
    }
    setOpenIndex((cur) => (cur === idx ? null : cur > idx ? cur - 1 : cur));
    onChange?.(next);
  }

  const [pendingAdd, setPendingAdd] = useState(null); // "weekly" | "monthly" | null
  const [quickNotice, setQuickNotice] = useState(null); // { kind: "success"|"error", text }
  const maxPresetsReached = presets.length >= 12;
  const formEnd = parseDateInput(campaignEndDate);
  const afterFormEnd = (date) => Boolean(formEnd && date > formEnd);

  function presetQuickType(p) {
    return String(p?.quickType || p?.scheduleConfig?.frequency || "").trim();
  }

  function hasQuickPreset(type) {
    return presets.some((p) => p?.uiMode === "quick" && presetQuickType(p) === type);
  }

  useEffect(() => {
    if (!quickNotice) return undefined;
    const t = setTimeout(() => setQuickNotice(null), 4000);
    return () => clearTimeout(t);
  }, [quickNotice]);

  function addPreset(nextPreset) {
    if (maxPresetsReached) {
      setQuickNotice({ kind: "error", text: "You can add up to 12 presets." });
      return false;
    }
    const nextIndex = presets.length;
    onChange?.([...(presets || []), nextPreset]);
    setOpenIndex(nextIndex);
    setQuickNotice({
      kind: "success",
      text: nextPreset.name
        ? `${nextPreset.name} added and opened below.`
        : "Preset added and opened below — give it a name.",
    });
    setPendingAdd(null);

    // The new card sits at the end of the list, so bring it into view.
    setTimeout(() => {
      cardRefs.current[nextIndex]?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }, 80);
    return true;
  }

  function addQuick(frequency, extra = {}) {
    if (hasQuickPreset(frequency)) {
      setQuickNotice({ kind: "error", text: "That preset is already added. Remove it first, or add a Custom preset." });
      return;
    }

    const start = quickStartDate(frequency, { ...extra, campaignStartDate });
    if (afterFormEnd(start)) {
      setQuickNotice({ kind: "error", text: "That start date is after the form end date." });
      return;
    }

    let name = "Daily";
    if (frequency === "weekly") {
      const day = WEEKDAYS.find((w) => w.value === Number(extra.weekday));
      name = `Weekly – ${day?.label || "Day"}`;
    } else if (frequency === "monthly") {
      const month = MONTHS.find((m) => m.value === Number(extra.month));
      name = `Monthly – ${month?.label || "Month"}`;
    } else if (frequency === "yearly") {
      name = "Annually";
    }

    const end = quickEndDate(start, campaignEndDate);
    addPreset({
      name,
      enabled: true,
      allowMissedMakeUp: false,
      sortOrder: String((presets.length + 1) * 10),
      scheduleType: "date_range",
      uiMode: "quick",
      quickType: frequency,
      scheduleConfig: {
        startDate: start.toISOString(),
        ...(end ? { endDate: end.toISOString() } : {}),
        frequency,
        ...(frequency === "weekly" ? { daysOfWeek: [Number(extra.weekday)] } : {}),
      },
    });
  }

  function matchesQuickRow(p, type) {
    if (type === "custom") return p?.uiMode === "custom";
    return p?.uiMode === "quick" && presetQuickType(p) === type;
  }

  function setRowEnabled(type, enabled) {
    onChange?.(presets.map((p) => (matchesQuickRow(p, type) ? { ...(p || {}), enabled } : p)));
    setQuickNotice(null);
  }

  function onQuickToggle(type, next) {
    setQuickNotice(null);
    const existing = presets.filter((p) => matchesQuickRow(p, type));

    if (type === "weekly" || type === "monthly") {
      if (!next) {
        if (pendingAdd === type) setPendingAdd(null);
        if (existing.length) setRowEnabled(type, false);
        return;
      }
      if (existing.length) setRowEnabled(type, true);
      else setPendingAdd(type);
      return;
    }

    if (type === "custom") {
      if (!existing.length) return;
      setRowEnabled(type, next);
      return;
    }

    if (!next) {
      if (existing.length) setRowEnabled(type, false);
      return;
    }
    if (!existing.length) addQuick(type);
    else setRowEnabled(type, true);
  }

  function renderPresetCard(p, idx, embedded = false) {
    return (
      <PresetCard
        key={p?.id || idx}
        embedded={embedded}
        innerRef={(el) => {
          cardRefs.current[idx] = el;
        }}
        open={openIndex === idx}
        onToggle={() => setOpenIndex((cur) => (cur === idx ? null : idx))}
        value={p}
        onChange={(next) => setPreset(idx, next)}
        onRemove={() => removePreset(idx)}
        onSetDefault={() => setDefault(idx)}
        disabled={disabled}
        errors={errors?.[idx]}
        campaignStartDate={campaignStartDate}
        campaignEndDate={campaignEndDate}
      />
    );
  }

  const quickTypes = ["daily", "weekly", "monthly", "yearly"];
  const otherPresets = presets
    .map((p, idx) => ({ p, idx }))
    .filter(
      ({ p }) =>
        !(p?.uiMode === "custom" || (p?.uiMode === "quick" && quickTypes.includes(presetQuickType(p)))),
    );

  return (
    <div className="space-y-4">
      {hideTitle ? null : (
        <SettingsGroup
          title="Recurring donations"
          description="Preset schedules and donor options for recurring gifts."
        />
      )}

      {allowRecurringDonations && sectionError ? (
        <Alert variant="destructive">
          <AlertDescription>{sectionError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-3">
      <div>
        <SettingsRows>
          <SettingsRow
            title="Allow recurring donations"
            info="Let donors set up weekly, monthly, or custom schedules. Turn this on to add preset schedules and recurring options."
            control={
              <Switch
                checked={Boolean(allowRecurringDonations)}
                onCheckedChange={disabled ? () => {} : onChangeAllowRecurringDonations}
                disabled={disabled}
              />
            }
          />
        </SettingsRows>
        <FieldError message={allowError} />
      </div>

      {allowRecurringDonations ? (
        <DependentBlock>

          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <div className="text-sm font-semibold text-foreground">Preset schedules</div>
                <InfoHint text="One-click schedule options shown to donors." label="About preset schedules" />
              </div>
              <div className="text-xs text-muted-foreground">
                {formEnd ? (
                  <>
                    Presets must start before the form ends{" "}
                    <span className="font-semibold text-foreground">({formatPresetDate(formEnd)})</span>.
                  </>
                ) : (
                  <span className="text-amber-700">No form end date — presets run until cancelled.</span>
                )}
              </div>
            </div>

            <div className="rounded-md p-3">
              <div className="space-y-2.5">
                {[
                  { type: "daily", label: "Daily", hint: hasQuickPreset("daily") ? "Already added" : "Every day", icon: "daily" },
                  { type: "weekly", label: "Weekly", hint: hasQuickPreset("weekly") ? "Already added" : "Pick a weekday", icon: "weekly" },
                  { type: "monthly", label: "Monthly", hint: hasQuickPreset("monthly") ? "Already added" : "Pick a month", icon: "monthly" },
                  { type: "yearly", label: "Annually", hint: hasQuickPreset("yearly") ? "Already added" : "Once a year", icon: "annually" },
                  { type: "custom", label: "Custom", hint: "Full control", icon: "custom" },
                ].map((row) => {
                  const rowPresets = presets
                    .map((p, idx) => ({ p, idx }))
                    .filter(({ p }) => matchesQuickRow(p, row.type));
                  const checkedByPreset = rowPresets.some(({ p }) => p?.enabled !== false);
                  const pending = pendingAdd === row.type;
                  const checked = checkedByPreset || pending;
                  const blockedStart =
                    (row.type === "daily" || row.type === "yearly") &&
                    afterFormEnd(quickStartDate(row.type, { campaignStartDate }));
                  const customComingSoon = row.type === "custom" && rowPresets.length === 0;
                  const switchDisabled = customComingSoon
                    ? true
                    : disabled || (!checked && (maxPresetsReached || blockedStart));
                  const hasExpanded =
                    ((row.type === "weekly" || row.type === "monthly") && pending) ||
                    (checked && rowPresets.length > 0);

                  return (
                    <div
                      key={row.type}
                      className={`overflow-hidden rounded-lg border border-border bg-card ${
                        customComingSoon ? "opacity-60" : ""
                      }`}
                    >
                      <ToggleClickArea
                        disabled={switchDisabled}
                        className="flex items-center justify-between gap-3 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="text-muted-foreground">
                            <PresetIcon name={row.icon} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <div className="text-sm font-semibold text-foreground">{row.label}</div>
                              {row.type === "custom" ? (
                                <Badge variant="secondary" className="text-[10px]">
                                  Coming soon
                                </Badge>
                              ) : null}
                            </div>
                            <div className="text-xs text-muted-foreground">{row.hint}</div>
                          </div>
                        </div>
                        <Switch
                          checked={checked}
                          onCheckedChange={(next) => onQuickToggle(row.type, Boolean(next))}
                          disabled={switchDisabled}
                          aria-label={`Toggle ${row.label} preset`}
                        />
                      </ToggleClickArea>

                      {hasExpanded ? (
                        <div className="space-y-3 border-t border-border p-3">
                      {row.type === "weekly" && pending ? (
                        <div>
                          <div className="mb-2 text-xs font-semibold text-foreground">
                            Which day should the weekly preset start?
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                            {WEEKDAYS.map((day) => {
                              const start = quickStartDate("weekly", { weekday: day.value, campaignStartDate });
                              const blocked = disabled || maxPresetsReached || afterFormEnd(start);
                              return (
                                <Button
                                  key={day.value}
                                  type="button"
                                  variant="outline"
                                  onClick={() => addQuick("weekly", { weekday: day.value })}
                                  disabled={blocked}
                                  className="h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left"
                                >
                                  <span className="text-xs font-semibold text-foreground">{day.label}</span>
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {blocked ? "After form end" : formatPresetDate(start)}
                                  </span>
                                </Button>
                              );
                            })}
                          </div>
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() => setPendingAdd(null)}
                            className="mt-2 h-auto px-0 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : null}

                      {row.type === "monthly" && pending ? (
                        <div>
                          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            Which month should the monthly preset start?
                            <InfoHint
                              text="Starts on the 1st of that month and moves to next year if that date has already passed."
                              label="About monthly preset start"
                              as="span"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                            {MONTHS.map((month) => {
                              const start = quickStartDate("monthly", { month: month.value, campaignStartDate });
                              const blocked = disabled || maxPresetsReached || afterFormEnd(start);
                              return (
                                <Button
                                  key={month.value}
                                  type="button"
                                  variant="outline"
                                  onClick={() => addQuick("monthly", { month: month.value })}
                                  disabled={blocked}
                                  className="h-auto flex-col items-start gap-0.5 whitespace-normal px-3 py-2 text-left"
                                >
                                  <span className="text-xs font-semibold text-foreground">{month.label}</span>
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {blocked ? "After form end" : formatPresetDate(start)}
                                  </span>
                                </Button>
                              );
                            })}
                          </div>
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            onClick={() => setPendingAdd(null)}
                            className="mt-2 h-auto px-0 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : null}

                      {checked && rowPresets.length ? (
                        <div className="space-y-2">
                          {rowPresets.map(({ p, idx }) => renderPresetCard(p, idx, true))}
                        </div>
                      ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {quickNotice ? (
                <div
                  className={`mt-2 text-xs ${
                    quickNotice.kind === "success" ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {quickNotice.text}
                </div>
              ) : null}
            </div>

            {otherPresets.length ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-foreground">Other presets ({otherPresets.length})</div>
                  <div className="text-xs text-muted-foreground">
                    {otherPresets.filter(({ p }) => p?.enabled !== false).length} enabled
                  </div>
                </div>
                {otherPresets.map(({ p, idx }) => renderPresetCard(p, idx))}
              </div>
            ) : presets.length === 0 ? (
              <div className="rounded-md border border-dashed px-4 py-6 text-center">
                <div className="text-sm font-semibold text-foreground">No presets yet</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Turn on a preset above to add your first schedule.
                </div>
              </div>
            ) : null}
          </div>
          <SettingsRows>
            <SettingsRow
              title="Let donors divide the total"
              info="When off, donors can only pay the same amount on each scheduled date."
              control={
                <Switch
                  checked={Boolean(allowRecurringSplit)}
                  onCheckedChange={disabled ? () => {} : onChangeAllowRecurringSplit}
                  disabled={disabled}
                />
              }
            />
            <SettingsRow
              title="Enable flexible recurring schedule"
              info="Let donors change, skip, or edit payments after the schedule is created."
              control={
                <Switch
                  checked={Boolean(allowFlexibleRecurringSchedule)}
                  onCheckedChange={disabled ? () => {} : onChangeAllowFlexibleRecurringSchedule}
                  disabled={disabled}
                />
              }
            />
            <SettingsRow
              title="Show custom recurring option"
              info="Let donors build their own recurring schedule instead of choosing a preset."
              control={
                <Switch
                  checked={Boolean(allowCustomRecurringSchedule)}
                  onCheckedChange={disabled ? () => {} : onChangeAllowCustomRecurringSchedule}
                  disabled={disabled}
                />
              }
            />
          </SettingsRows>
        </DependentBlock>
      ) : null}
      </div>
    </div>
  );
}

export default RecurringPresetsEditor;
