"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import MultiSelectFilter from "@/app/admin/fund-breakdown/components/MultiSelectFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const TablesColumnsCard = ({
  entities = [],
  loading = false,
  selection = {},
  selectedTables = [],
  allTablesSelected = false,
  expanded = {},
  setExpanded,
  toggleAllTables,
  toggleTable,
  toggleColumn,
  setAllColumns,
  clearColumns,
  rowOptions = {},
  rowSelection = {},
  setRowSelection,
}) => {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const visibleEntities = q
    ? entities.filter((entity) => String(entity.label || "").toLowerCase().includes(q))
    : entities;

  return (
    <Card className="hc-animate-fade-up gap-0 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-foreground">
            <span className="hidden sm:inline">1. </span>Tables &amp; columns
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only business data is available. Sensitive fields are never listed. For Campaigns and
            Campaign Forms you can pick exact rows.
          </p>
        </div>

        {!loading && entities.length > 0 ? (
          <div className="flex min-h-11 items-center gap-2 sm:min-h-0 sm:shrink-0 sm:pt-0.5">
            <Checkbox
              id="export-select-all"
              checked={allTablesSelected}
              indeterminate={!allTablesSelected && selectedTables.length > 0}
              onCheckedChange={toggleAllTables}
            />
            <Label
              htmlFor="export-select-all"
              className="flex min-h-11 cursor-pointer items-center text-sm font-medium sm:min-h-0"
            >
              Select all
              <span className="ml-1.5 font-normal text-muted-foreground">
                ({selectedTables.length} of {entities.length})
              </span>
            </Label>
          </div>
        ) : null}
      </div>

      {!loading && entities.length > 0 ? (
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tables…"
            aria-label="Search tables"
            className="h-11 pl-9 text-base sm:h-9 sm:text-sm"
          />
        </div>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-2">
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {visibleEntities.length === 0 ? (
            <div className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
              No tables match your search.
            </div>
          ) : null}

          {visibleEntities.map((entity) => {
            const cols = selection[entity.key];
            const isSelected = Array.isArray(cols) && cols.length > 0;
            const open = expanded[entity.key];

            return (
              <div key={entity.key} className="rounded-lg border">
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={Boolean(open)}
                  onClick={() => setExpanded((e) => ({ ...e, [entity.key]: !e[entity.key] }))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setExpanded((e) => ({ ...e, [entity.key]: !e[entity.key] }));
                    }
                  }}
                  className="flex cursor-pointer flex-nowrap items-center gap-1.5 p-2 hover:bg-muted/50 sm:gap-3 sm:p-3"
                >
                  <span
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                    className="flex size-11 shrink-0 items-center justify-center sm:size-auto"
                  >
                    <Checkbox
                      checked={isSelected}
                      aria-label={`Select ${entity.label}`}
                      onCheckedChange={() => toggleTable(entity)}
                    />
                  </span>

                  <span
                    className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground"
                    title={entity.label}
                  >
                    {entity.label}
                  </span>

                  {isSelected ? (
                    <Badge variant="secondary" className="shrink-0 font-semibold">
                      {cols.length} column{cols.length !== 1 ? "s" : ""}
                    </Badge>
                  ) : null}

                  <span className="inline-flex shrink-0 items-center justify-center text-xs font-semibold text-muted-foreground">
                    <span className="hidden sm:inline">{open ? "Hide columns" : "Columns"}</span>
                    <ChevronDown
                      className={`size-4 transition-transform sm:hidden ${open ? "rotate-180" : ""}`}
                    />
                  </span>
                </div>

                {isSelected && entity.selectableRows ? (
                  <div className="border-t px-3 py-2.5">
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Rows to export
                    </div>
                    <div className="[&_button]:h-11 sm:[&_button]:h-8">
                      <MultiSelectFilter
                        options={rowOptions[entity.key] || []}
                        value={rowSelection[entity.key] || []}
                        onChange={(ids) => setRowSelection((prev) => ({ ...prev, [entity.key]: ids }))}
                        placeholder={entity.key === "campaigns" ? "All campaigns" : "All forms"}
                        allOptionLabel={entity.key === "campaigns" ? "All campaigns" : "All forms"}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Leave empty to export every row.
                    </p>
                  </div>
                ) : null}

                {open ? (
                  <div className="border-t p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-11 sm:h-7"
                        onClick={() => setAllColumns(entity, "defaults")}
                      >
                        Defaults
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-11 sm:h-7"
                        onClick={() => setAllColumns(entity, "all")}
                      >
                        Select all
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-11 text-muted-foreground sm:h-7"
                        onClick={() => clearColumns(entity)}
                      >
                        Clear
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2 md:grid-cols-3">
                      {entity.columns.map((col) => {
                        const colId = `export-col-${entity.key}-${col.key}`;
                        return (
                          <div key={col.key} className="flex min-h-11 items-center gap-2 sm:min-h-0">
                            <Checkbox
                              id={colId}
                              checked={Array.isArray(cols) && cols.includes(col.key)}
                              onCheckedChange={() => toggleColumn(entity, col.key)}
                            />
                            <Label
                              htmlFor={colId}
                              className="flex min-h-11 flex-1 cursor-pointer items-center text-[13px] font-normal leading-snug text-foreground sm:min-h-0"
                            >
                              {col.label}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default TablesColumnsCard;
