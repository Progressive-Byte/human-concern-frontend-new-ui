"use client";

import { useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";

function toLocalDate(value) {
  const s = String(value || "").trim();
  if (!s) return null;
  const t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00` : s);
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const MiniCalendar = ({ selectedDates, onToggleDate, disablePast = false, minDate, maxDate, defaultMonth }) => {
  const list = Array.isArray(selectedDates) ? selectedDates : [];
  const selected = useMemo(() => list.map(toLocalDate).filter(Boolean), [list]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = toLocalDate(minDate);
  const max = toLocalDate(maxDate);

  const matchers = [];
  if (disablePast) matchers.push({ before: today });
  if (min) matchers.push({ before: min });
  if (max) matchers.push({ after: max });

  return (
    <Calendar
      mode="multiple"
      selected={selected}
      onDayClick={(day) => onToggleDate?.(toDateString(day))}
      disabled={matchers}
      defaultMonth={toLocalDate(defaultMonth) || undefined}
      className="p-0"
    />
  );
};

export default MiniCalendar;
