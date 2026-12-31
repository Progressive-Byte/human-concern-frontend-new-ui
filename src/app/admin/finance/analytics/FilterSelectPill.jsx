"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL_VALUE = "__all__";

function toValue(value) {
  return value === "" || value === null || value === undefined ? ALL_VALUE : String(value);
}

function fromValue(value) {
  return value === ALL_VALUE ? "" : value;
}

const FilterSelectPill = ({
  label,
  value,
  options = [],
  onChange,
  alwaysShowValue = false,
  className = "",
}) => {
  const items = options.map((option) => ({
    value: toValue(option.value),
    label: option.label,
  }));
  const hasValue = Boolean(value);
  const showValue = alwaysShowValue || hasValue;

  return (
    <Select
      items={items}
      value={toValue(value)}
      onValueChange={(next) => onChange?.(fromValue(next))}
    >
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-8 w-fit gap-1.5 rounded-lg px-2.5 text-sm max-sm:text-xs",
          hasValue && !alwaysShowValue ? "border-primary/40 bg-primary/5" : "",
          className
        )}
      >
        {showValue ? (
          <>
            <span className="text-muted-foreground">{label}</span>
            <SelectValue className="font-medium text-foreground" />
          </>
        ) : (
          <>
            <Plus className="size-3.5 text-muted-foreground" />
            <span>{label}</span>
          </>
        )}
      </SelectTrigger>
      <SelectContent align="start" sideOffset={4}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default FilterSelectPill;
