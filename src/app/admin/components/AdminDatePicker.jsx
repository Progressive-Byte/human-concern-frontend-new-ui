"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function parseDate(value) {
  const s = String(value || "").trim();
  if (!s) return undefined;
  const t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00` : s);
  if (Number.isNaN(t)) return undefined;
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const AdminDatePicker = ({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  id,
  className,
  minDate,
  maxDate,
  disablePast = false,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);

  const selected = parseDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const min = parseDate(minDate);
  const max = parseDate(maxDate);

  const matchers = [];
  if (disablePast) matchers.push({ before: today });
  if (min) matchers.push({ before: min });
  if (max) matchers.push({ after: max });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(buttonVariants({ variant: "outline", className: "w-full justify-start gap-2 border-input font-normal shadow-sm" }), className)}
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {selected ? toValue(selected) : placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(day) => {
            if (!day) return;
            onChange?.(toValue(day));
            setOpen(false);
          }}
          disabled={matchers}
          defaultMonth={selected}
        />
      </PopoverContent>
    </Popover>
  );
};

export default AdminDatePicker;
