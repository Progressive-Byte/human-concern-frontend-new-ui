"use client";

import { CalendarIcon } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function rangeLabel(from, to) {
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `until ${to}`;
  return "";
}

const CampaignsCreatedFilter = ({ from, to, onChange }) => {
  const label = rangeLabel(from, to);

  return (
    <Popover>
      <PopoverTrigger
        type="button"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-8 gap-1.5 rounded-lg px-2.5 text-xs font-normal",
          label ? "border-primary/40 bg-primary/5" : ""
        )}
      >
        <CalendarIcon className="size-3.5 text-muted-foreground" />
        <span className={label ? "text-muted-foreground" : ""}>Created</span>
        {label ? <span className="font-medium text-foreground">{label}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[320px] max-w-[calc(100vw-2rem)]">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">From</Label>
            <AdminDatePicker
              value={from}
              onChange={(next) => onChange?.({ createdFrom: next })}
              maxDate={to}
              placeholder="Any date"
              ariaLabel="Created from"
              className="h-8 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">To</Label>
            <AdminDatePicker
              value={to}
              onChange={(next) => onChange?.({ createdTo: next })}
              minDate={from}
              placeholder="Any date"
              ariaLabel="Created to"
              className="h-8 text-xs"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange?.({ createdFrom: "", createdTo: "" })}
          disabled={!label}
          className="self-start text-xs text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          Clear dates
        </button>
      </PopoverContent>
    </Popover>
  );
};

export default CampaignsCreatedFilter;
