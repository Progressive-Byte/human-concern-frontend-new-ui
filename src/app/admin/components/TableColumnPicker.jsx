"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Columns3, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

const STORAGE_KEY = "hc-admin-table-columns:v8";

function sanitizeKey(key) {
  return String(key || "table").replace(/[^a-zA-Z0-9_-]/g, "-");
}

export function tableColumnClass(tableKey) {
  return `admin-cols-${sanitizeKey(tableKey)}`;
}

const DEFAULT_HIDDEN = {
  donations: ["paymentId", "source", "cause", "tip", "fee", "net"],
  schedules: ["source", "cause", "totalAmount"],
  "fund-breakdown": ["donations", "forms", "campaigns"],
  forms: ["causeCode", "designation", "published"],
  campaigns: ["goal", "formGoal", "published"],
  causes: ["created"],
  addons: ["amount"],
};

const CAUSES_CREATED_HIDDEN_KEY = "hc-admin-table-columns:causes-created-hidden";
const ADDONS_AMOUNT_HIDDEN_KEY = "hc-admin-table-columns:addons-amount-hidden";

function defaultHiddenFor(tableKey, columns) {
  const allowed = new Set(columns.filter((column) => !column.fixed).map((column) => column.key));
  return new Set((DEFAULT_HIDDEN[tableKey] || []).filter((key) => allowed.has(key)));
}

function readHidden(tableKey, columns) {
  if (typeof window === "undefined") return defaultHiddenFor(tableKey, columns);
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (!Array.isArray(all?.[tableKey])) return defaultHiddenFor(tableKey, columns);
    const stored = all[tableKey];
    const allowed = new Set(columns.filter((column) => !column.fixed).map((column) => column.key));
    const hidden = new Set(stored.filter((key) => allowed.has(key)));
    if (tableKey === "causes" && !localStorage.getItem(CAUSES_CREATED_HIDDEN_KEY)) {
      hidden.add("created");
      all[tableKey] = Array.from(hidden);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      localStorage.setItem(CAUSES_CREATED_HIDDEN_KEY, "1");
    }
    if (tableKey === "addons" && !localStorage.getItem(ADDONS_AMOUNT_HIDDEN_KEY)) {
      hidden.add("amount");
      all[tableKey] = Array.from(hidden);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      localStorage.setItem(ADDONS_AMOUNT_HIDDEN_KEY, "1");
    }
    return hidden;
  } catch {
    return defaultHiddenFor(tableKey, columns);
  }
}

function useTableColumns(tableKey, columns) {
  const [hidden, setHidden] = useState(() => defaultHiddenFor(tableKey, columns));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHidden(readHidden(tableKey, columns));
    setHydrated(true);
  }, [tableKey, columns]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      all[tableKey] = Array.from(hidden);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {}
  }, [hidden, tableKey, hydrated]);

  function toggle(key) {
    const column = columns.find((item) => item.key === key);
    if (!column || column.fixed) return;
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function reset() {
    setHidden(defaultHiddenFor(tableKey, columns));
  }

  return { hidden, toggle, reset };
}

export default function TableColumnPicker({ tableKey, columns = [], className = "" }) {
  const { hidden, toggle, reset } = useTableColumns(tableKey, columns);

  const hiddenIndices = columns
    .filter((column) => !column.fixed && hidden.has(column.key))
    .map((column) => column.index)
    .filter((index) => Number.isInteger(index) && index > 0);
  const visibleCount = Math.max(0, columns.length - hidden.size);

  const scope = tableColumnClass(tableKey);
  const selectors = hiddenIndices
    .map((index) => `.${scope} th:nth-child(${index}), .${scope} td:nth-child(${index})`)
    .join(", ");

  return (
    <>
      {selectors ? <style>{`${selectors} { display: none !important; }`}</style> : null}
      <div className={`flex items-center justify-end ${className}`.trim()}>
        <Popover>
          <PopoverTrigger
            aria-label={`Choose columns (${visibleCount} of ${columns.length} visible)`}
            className="flex h-8 w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="inline-flex items-center gap-1.5">
              <Columns3 className="size-4" />
              Columns
              <span className="text-xs text-muted-foreground">
                ({visibleCount}/{columns.length})
              </span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60 max-w-[calc(100vw-2rem)] p-2">
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Show columns</div>
            <div className="flex max-h-[320px] flex-col gap-0.5 overflow-y-auto">
              {columns.map((column) => {
                const id = `col-${sanitizeKey(tableKey)}-${sanitizeKey(column.key)}`;
                return (
                  <label
                    key={column.key}
                    htmlFor={id}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
                      column.fixed ? "cursor-default opacity-70" : "cursor-pointer hover:bg-muted/60"
                    }`}
                  >
                    <Checkbox
                      id={id}
                      checked={column.fixed ? true : !hidden.has(column.key)}
                      disabled={column.fixed}
                      onCheckedChange={() => toggle(column.key)}
                    />
                    <span className="min-w-0 flex-1 truncate">{column.label}</span>
                    {column.fixed ? (
                      <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                        fixed
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
            <Separator className="my-2" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={reset}
              className="w-full justify-start gap-2"
            >
              <RotateCcw className="size-4" />
              Reset columns
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
