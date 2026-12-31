"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { filterTriggerClass } from "@/app/admin/components/filterTriggerClass";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// For each filter inside: fills the row and pushes the arrow to the right edge.
export const MORE_FILTER_ROW = "w-full justify-start [&>*:last-child]:ml-auto";

const MoreFiltersPopover = ({ activeCount = 0, children }) => (
  <Popover>
    <PopoverTrigger type="button" className={filterTriggerClass}>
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
      {children}
    </PopoverContent>
  </Popover>
);

export default MoreFiltersPopover;
