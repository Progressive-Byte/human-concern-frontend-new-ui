"use client";

import { useMemo, useState } from "react";
import { ChevronsUpDown, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { REGION_LIST, getRegionInfo } from "./constants";

const RegionMultiSelect = ({ value = [], onChange, disabled = false, maxItems = 20 }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const regions = useMemo(() => (Array.isArray(value) ? value.filter(Boolean) : []), [value]);
  const selectedSet = useMemo(() => new Set(regions), [regions]);
  const validCodes = useMemo(() => new Set(REGION_LIST.map((r) => r.code)), []);

  const { validSelected, unknownSelected } = useMemo(() => {
    const valid = [];
    const unknown = [];
    regions.forEach((code) => {
      if (validCodes.has(code)) valid.push(code);
      else unknown.push(code);
    });
    return { validSelected: valid, unknownSelected: unknown };
  }, [regions, validCodes]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REGION_LIST.filter(
      (r) => !q || r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
    );
  }, [search]);

  function toggle(code) {
    if (disabled) return;
    if (selectedSet.has(code)) {
      onChange?.(regions.filter((r) => r !== code));
    } else {
      if (regions.length >= maxItems) return;
      onChange?.([...regions, code]);
    }
  }

  const selectedInfo = validSelected
    .map((c) => getRegionInfo(c) || { code: c, name: c, flag: "🏷️" })
    .filter(Boolean);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger
        type="button"
        disabled={disabled}
        className="flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-left text-sm font-normal shadow-xs outline-none transition hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-expanded:border-ring"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {selectedInfo.length === 0 && unknownSelected.length === 0 ? (
            <span className="text-sm text-muted-foreground">Select regions (optional)…</span>
          ) : (
            <>
              {selectedInfo.map((info, i) => (
                <Badge key={info.code + i} variant="secondary" className="gap-1">
                  <span>{info.flag || "🏷️"}</span>
                  <span>{info.code}</span>
                </Badge>
              ))}
              {unknownSelected.map((code, i) => (
                <Badge key={`unknown-${code}-${i}`} variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                  <span>🏷️</span>
                  <span>{code}</span>
                </Badge>
              ))}
            </>
          )}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[340px] max-w-[calc(100vw-2rem)] p-0">
        <Command shouldFilter={false}>
          <CommandInput value={search} onValueChange={setSearch} placeholder="Search region code or name…" />
          <CommandList>
            {visible.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">No regions match.</div>
            ) : (
              <CommandGroup>
                {visible.map((r) => {
                  const checked = selectedSet.has(r.code);
                  return (
                    <CommandItem
                      key={r.code}
                      value={r.code}
                      data-checked={checked}
                      disabled={disabled || (!checked && regions.length >= maxItems)}
                      onSelect={() => toggle(r.code)}
                    >
                      <span className="text-base leading-none">{r.flag || "🏷️"}</span>
                      <span className="w-20 shrink-0 text-xs font-bold text-foreground">{r.code}</span>
                      <span className="flex-1 truncate text-sm text-muted-foreground">{r.name}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}

            {unknownSelected.length > 0 ? (
              <CommandGroup heading="Custom tags">
                {unknownSelected.map((code) => (
                  <CommandItem
                    key={`custom-${code}`}
                    value={`custom-${code}`}
                    data-checked
                    onSelect={() => onChange?.(regions.filter((r) => r !== code))}
                  >
                    <span>🏷️</span>
                    <span className="text-sm">{code}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>

          <div className="flex items-center justify-between border-t bg-muted/50 px-3 py-2">
            <div className="text-xs text-muted-foreground">
              <span className="font-bold text-foreground">{regions.length}</span>
              {" / "}
              {maxItems} selected
              {unknownSelected.length > 0 ? <span className="ml-2 text-amber-600">({unknownSelected.length} custom)</span> : null}
            </div>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default RegionMultiSelect;
