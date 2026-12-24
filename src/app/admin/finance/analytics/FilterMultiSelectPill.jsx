"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const normalize = (list) => (Array.isArray(list) ? list.map(String) : []);

const FilterMultiSelectPill = ({
  label,
  values = [],
  options = [],
  onChange,
  allOptionLabel = "",
}) => {
  const applied = normalize(values);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(applied);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => String(option.label || "").toLowerCase().includes(needle));
  }, [options, query]);

  const labelFor = (value) =>
    options.find((option) => String(option.value) === String(value))?.label || value;

  function toggle(value) {
    const key = String(value);
    setDraft((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function handleOpenChange(next) {
    if (next) {
      setDraft(applied);
      setQuery("");
    }
    setOpen(next);
  }

  function apply() {
    const changed =
      draft.length !== applied.length || draft.some((item) => !applied.includes(item));
    if (changed) onChange?.(draft);
    setOpen(false);
  }

  const hasValue = applied.length > 0;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        type="button"
        aria-label={label}
        className={cn(
          "flex h-8 w-fit items-center justify-between gap-2 rounded-lg border border-input bg-background px-2.5 text-xs whitespace-nowrap text-foreground shadow-sm transition-[color,box-shadow,background-color] outline-none select-none hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-expanded:border-ring aria-expanded:ring-[3px] aria-expanded:ring-ring/30",
          hasValue ? "border-primary/50 bg-primary/5" : ""
        )}
      >
        {hasValue ? (
          <>
            <ListChecks className="size-3.5 text-muted-foreground" />
            <span className="text-muted-foreground">{label}</span>
            <span className="max-w-[160px] truncate font-medium text-foreground">
              {applied.length === 1 ? labelFor(applied[0]) : `${applied.length} selected`}
            </span>
          </>
        ) : (
          <>
            <ListChecks className="size-3.5 text-muted-foreground" />
            <span>{label}</span>
          </>
        )}
        <ChevronDown
          className={cn(
            "size-4 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[260px] max-w-[calc(100vw-2rem)] p-0">
        <Command shouldFilter={false}>
          <CommandInput value={query} onValueChange={setQuery} placeholder="Search..." />
          <CommandList>
            <CommandGroup>
              {allOptionLabel ? (
                <CommandItem
                  value="__all__"
                  data-checked={draft.length === 0}
                  onSelect={() => setDraft([])}
                >
                  <span className="truncate">{allOptionLabel}</span>
                </CommandItem>
              ) : null}
              {filtered.map((option) => {
                const key = String(option.value);
                const checked = draft.includes(key);
                return (
                  <CommandItem key={key} value={key} onSelect={() => toggle(key)}>
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background"
                      )}
                    >
                      {checked ? <Check className="size-3" /> : null}
                    </span>
                    <span className="truncate">{option.label}</span>
                  </CommandItem>
                );
              })}
              {filtered.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No matches
                </div>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
        <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <button
            type="button"
            onClick={() => setDraft([])}
            disabled={!draft.length}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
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

export default FilterMultiSelectPill;
