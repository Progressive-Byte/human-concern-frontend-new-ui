"use client";

import { useMemo, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Command, CommandInput, CommandList } from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CURRENCY_LIST, getCurrencyInfo } from "./constants";

const CurrencyMultiSelect = ({
  supportedCurrencies = [],
  defaultCurrency = "",
  provider,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const currencies = Array.isArray(supportedCurrencies) ? supportedCurrencies.filter(Boolean) : [];

  const { selectedSet, defaultCode } = useMemo(() => {
    const s = new Set(currencies);
    const d = defaultCurrency && s.has(defaultCurrency) ? defaultCurrency : currencies[0] || "";
    return { selectedSet: s, defaultCode: d };
  }, [currencies, defaultCurrency]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CURRENCY_LIST.filter(
      (c) =>
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.symbol || "").toLowerCase().includes(q)
    ).slice(0, 60);
  }, [search]);

  function toggle(code) {
    if (disabled) return;
    if (selectedSet.has(code)) {
      const next = currencies.filter((c) => c !== code);
      const nextDefault = defaultCode === code ? (next[0] || "") : defaultCode;
      onChange?.(next, nextDefault);
    } else {
      const next = [...currencies, code];
      onChange?.(next, defaultCode || code);
    }
  }

  function setDefault(code) {
    if (disabled || !selectedSet.has(code)) return;
    onChange?.(currencies, code);
  }

  const selectedInfo = currencies
    .map((c) => getCurrencyInfo(c) || { code: c, name: c, flag: "", symbol: "" })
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
        className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-lg border bg-background px-3 py-1.5 text-left text-sm font-normal shadow-xs outline-none transition hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-expanded:border-ring ${
          !disabled && currencies.length === 0 ? "border-destructive" : "border-input"
        }`}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {selectedInfo.length === 0 ? (
            <span className="text-sm text-muted-foreground">Select supported currencies…</span>
          ) : (
            selectedInfo.map((info, i) => {
              const isDef = info.code === defaultCode;
              return (
                <Badge
                  key={info.code + i}
                  variant={isDef ? "default" : "secondary"}
                  className="gap-1"
                >
                  <span>{info.flag || "💱"}</span>
                  <span>{info.code}</span>
                  {isDef ? <span className="rounded-full bg-background/20 px-1 text-xs">DEFAULT</span> : null}
                </Badge>
              );
            })
          )}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[360px] max-w-[calc(100vw-2rem)] p-0">
        <Command shouldFilter={false}>
          <CommandInput value={search} onValueChange={setSearch} placeholder="Search currency, code or symbol…" />
          <CommandList>
            {visible.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">No currencies match.</div>
            ) : (
              <div className="space-y-0.5 p-1">
                {visible.map((c) => {
                  const checked = selectedSet.has(c.code);
                  const isDef = checked && c.code === defaultCode;
                  const checkboxId = `ccb-${provider || "p"}-${c.code}`;
                  return (
                    <div key={c.code} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50">
                      <Checkbox id={checkboxId} checked={checked} disabled={disabled} onCheckedChange={() => toggle(c.code)} />
                      <Label htmlFor={checkboxId} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 font-normal">
                        <span className="text-base leading-none">{c.flag || "💱"}</span>
                        <span className="w-10 shrink-0 text-xs font-bold text-foreground">{c.code}</span>
                        <span className="flex-1 truncate text-sm text-muted-foreground">{c.name}</span>
                        <span className="w-5 shrink-0 text-right text-xs text-muted-foreground">{c.symbol || ""}</span>
                      </Label>
                      <Button
                        type="button"
                        size="xs"
                        variant={isDef ? "default" : "outline"}
                        disabled={disabled || !checked}
                        onClick={() => setDefault(c.code)}
                        title={
                          isDef
                            ? `${c.code} is the ${provider || "gateway"} default`
                            : checked
                              ? `Set ${c.code} as ${provider || "gateway"} default`
                              : "Select currency first to make it default"
                        }
                      >
                        {isDef ? "★ DEFAULT" : "Make default"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CommandList>

          <div className="flex items-center justify-between border-t bg-muted/50 px-3 py-2">
            <div className="text-xs text-muted-foreground">
              <span className="font-bold text-foreground">{currencies.length}</span> selected ·{" "}
              {defaultCode ? (
                <span>default <span className="font-bold text-foreground">{defaultCode}</span></span>
              ) : (
                <span className="text-amber-600">no default</span>
              )}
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

export default CurrencyMultiSelect;
