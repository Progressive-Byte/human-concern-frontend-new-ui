"use client";

import MultiSelectFilter from "@/app/admin/fund-breakdown/components/MultiSelectFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  return (
    <Card className="hc-animate-fade-up gap-0 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">1. Tables &amp; columns</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only business data is available. Sensitive fields are never listed. For Campaigns and
            Campaign Forms you can pick exact rows.
          </p>
        </div>

        {!loading && entities.length > 0 ? (
          <div className="flex shrink-0 items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
            <Checkbox
              id="export-select-all"
              checked={allTablesSelected}
              indeterminate={!allTablesSelected && selectedTables.length > 0}
              onCheckedChange={toggleAllTables}
            />
            <Label htmlFor="export-select-all" className="cursor-pointer text-sm font-semibold">
              Select all tables and columns
              <span className="ml-1.5 font-normal text-muted-foreground">
                ({selectedTables.length} of {entities.length})
              </span>
            </Label>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="mt-6 space-y-2">
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {entities.map((entity) => {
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
                  className="flex cursor-pointer flex-wrap items-center gap-3 p-3 hover:bg-muted/50"
                >
                  <span
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <Checkbox
                      checked={isSelected}
                      aria-label={`Select ${entity.label}`}
                      onCheckedChange={() => toggleTable(entity)}
                    />
                  </span>

                  <span className="text-sm font-semibold text-foreground">{entity.label}</span>

                  {isSelected ? (
                    <Badge variant="secondary" className="font-semibold">
                      {cols.length} column{cols.length !== 1 ? "s" : ""}
                    </Badge>
                  ) : null}

                  <span className="ml-auto text-xs font-semibold text-muted-foreground">
                    {open ? "Hide columns" : "Columns"}
                  </span>
                </div>

                {isSelected && entity.selectableRows ? (
                  <div className="border-t px-3 py-2.5">
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Rows to export
                    </div>
                    <MultiSelectFilter
                      options={rowOptions[entity.key] || []}
                      value={rowSelection[entity.key] || []}
                      onChange={(ids) => setRowSelection((prev) => ({ ...prev, [entity.key]: ids }))}
                      placeholder={entity.key === "campaigns" ? "All campaigns" : "All forms"}
                      allOptionLabel={entity.key === "campaigns" ? "All campaigns" : "All forms"}
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Leave empty to export every row.
                    </p>
                  </div>
                ) : null}

                {open ? (
                  <div className="border-t p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setAllColumns(entity, "defaults")}>
                        Defaults
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setAllColumns(entity, "all")}>
                        Select all
                      </Button>
                      <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => clearColumns(entity)}>
                        Clear
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3">
                      {entity.columns.map((col) => {
                        const colId = `export-col-${entity.key}-${col.key}`;
                        return (
                          <div key={col.key} className="flex items-center gap-2">
                            <Checkbox
                              id={colId}
                              checked={Array.isArray(cols) && cols.includes(col.key)}
                              onCheckedChange={() => toggleColumn(entity, col.key)}
                            />
                            <Label htmlFor={colId} className="cursor-pointer text-xs font-normal text-foreground">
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
