"use client";

import { useMemo, useState } from "react";
import { ChevronsUpDown, Filter, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const MultiSelectFilter = ({
  id,
  options = [],
  value = [],
  onChange,
  disabled = false,
  placeholder = "All",
  allOptionLabel = "",
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => String(option.label || "").toLowerCase().includes(needle));
  }, [options, query]);

  const labelFor = (idValue) => options.find((option) => option.value === idValue)?.label || idValue;

  function toggle(optionValue) {
    onChange?.(value.includes(optionValue) ? value.filter((item) => item !== optionValue) : [...value, optionValue]);
  }

  return (
    <div className="min-w-0">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(buttonVariants({ variant: "outline", className: "h-8 w-full justify-between gap-2 text-xs font-normal" }))}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Filter className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{value.length ? `${value.length} selected` : placeholder}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>

        <PopoverContent align="start" className="w-[320px] max-w-[calc(100vw-2rem)] p-0">
          <Command shouldFilter={false}>
            <CommandInput value={query} onValueChange={setQuery} placeholder="Search..." />
            <CommandList>
              {allOptionLabel ? (
                <CommandGroup>
                  <CommandItem value="__all__" data-checked={value.length === 0} onSelect={() => onChange?.([])}>
                    <span className="truncate">{allOptionLabel}</span>
                  </CommandItem>
                </CommandGroup>
              ) : null}

              {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">No matches</div>
              ) : (
                <CommandGroup>
                  {filtered.map((option) => {
                    const checked = value.includes(option.value);
                    return (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        data-checked={checked}
                        onSelect={() => toggle(option.value)}
                      >
                        <span className="truncate">{option.label}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {value.map((optionValue) => (
            <Badge key={optionValue} variant="secondary" className="max-w-full gap-1 pr-1">
              <span className="min-w-0 truncate">{labelFor(optionValue)}</span>
              <button
                type="button"
                onClick={() => toggle(optionValue)}
                aria-label={`Remove ${labelFor(optionValue)}`}
                className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          <Button variant="link" size="sm" onClick={() => onChange?.([])} className="h-auto p-0">
            Clear
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default MultiSelectFilter;
