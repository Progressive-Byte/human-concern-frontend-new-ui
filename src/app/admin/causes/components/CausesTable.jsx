"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import CauseRowActions from "./CauseRowActions";
import CauseStatusPill from "./CauseStatusPill";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function SortableHead({ label, field, sort, order, onSort }) {
  const active = sort === field;
  const Icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;

  return (
    <TableHead
      aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"}
      className="h-11 px-0 text-xs font-semibold text-foreground"
    >
      <button
        type="button"
        onClick={() => onSort?.(field)}
        className="flex h-11 w-full items-center gap-1 px-4 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80"
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

const CausesTable = ({
  items,
  loading,
  pagination,
  sort = "createdAt",
  order = "desc",
  hasActiveFilters = false,
  onSort,
  onClearFilters,
  onCreate,
  onPrevPage,
  onNextPage,
  onEdit,
  onToggleEnabled,
  onArchive,
  onRestore,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const [togglingId, setTogglingId] = useState(null);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 50);
  const total = Number(pagination?.total || 0);
  const totalPages = Number(pagination?.totalPages || 1);
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  async function handleToggle(item, next) {
    if (!item?.id || togglingId) return;
    setTogglingId(item.id);
    try {
      await onToggleEnabled?.(item.id, next);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl bg-card/40 p-1">
        <TooltipProvider delay={100}>
          <Table className={`${tableColumnClass("causes")} min-w-[980px]`}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="Cause" field="name" sort={sort} order={order} onSort={onSort} />
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Fund Code</TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Description</TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Zakat Eligible</TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Status</TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">
                  <Tooltip>
                    <TooltipTrigger
                      render={<span tabIndex={0} className="cursor-help">Enabled</span>}
                    />
                    <TooltipContent>Enabled causes are available in forms. Causes used by active forms cannot be disabled.</TooltipContent>
                  </Tooltip>
                </TableHead>
                <SortableHead label="Created On" field="createdAt" sort={sort} order={order} onSort={onSort} />
                <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                [0, 1, 2, 3].map((row) => (
                  <TableRow key={row} className="hover:bg-transparent">
                    <TableCell colSpan={8} className="h-12 px-4 py-2">
                      <Skeleton className="h-6 w-full rounded-md" />
                    </TableCell>
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8} className="h-[240px] px-4 py-0 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <p className="text-base font-semibold text-foreground">
                        {hasActiveFilters ? "No causes found" : "No causes yet"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {hasActiveFilters
                          ? "No causes match these filters."
                          : "Create your first donation cause to get started."}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        {hasActiveFilters ? (
                          <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                            Clear filters
                          </Button>
                        ) : null}
                        {onCreate ? (
                          <Button type="button" size="sm" onClick={onCreate}>
                            Create Cause
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((item) => {
                  const archived = String(item?.status || "").toLowerCase() === "archived";
                  const toggling = togglingId === item?.id;
                  const switchControl = (
                    <Switch
                      checked={Boolean(item?.enabled)}
                      disabled={archived || toggling}
                      onCheckedChange={(next) => handleToggle(item, next)}
                      aria-label={
                        archived
                          ? `${item?.name || "Cause"} is archived and cannot be enabled`
                          : `${item?.enabled ? "Disable" : "Enable"} ${item?.name || "cause"}`
                      }
                    />
                  );

                  return (
                    <TableRow key={item?.id || item?.name} className="group hover:bg-muted/50">
                      <TableCell className="h-12 w-[280px] max-w-[280px] px-4 py-0">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                            {item?.icon || "❤️"}
                          </div>
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <button
                                  type="button"
                                  onClick={() => onEdit?.(item)}
                                  className="min-w-0 truncate text-left font-medium text-foreground group-hover:underline"
                                >
                                  {item?.name || "—"}
                                </button>
                              }
                            />
                            <TooltipContent>{item?.name || "—"}</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>

                      <TableCell className="h-12 px-4 py-0">
                        <Badge variant="secondary" className="font-mono">{item?.fundCode || "—"}</Badge>
                      </TableCell>

                      <TableCell className="h-12 w-[320px] max-w-[320px] px-4 py-0 text-muted-foreground">
                        <Tooltip>
                          <TooltipTrigger
                            render={<div className="truncate">{item?.description || "—"}</div>}
                          />
                          <TooltipContent>{item?.description || "—"}</TooltipContent>
                        </Tooltip>
                      </TableCell>

                      <TableCell className="h-12 px-4 py-0">
                        <Badge variant={item?.zakatEligible ? "secondary" : "outline"} className={item?.zakatEligible ? "" : "text-muted-foreground"}>
                          {item?.zakatEligible ? "Yes" : "No"}
                        </Badge>
                      </TableCell>

                      <TableCell className="h-12 px-4 py-0">
                        <CauseStatusPill status={item?.status} />
                      </TableCell>

                      <TableCell className="h-12 px-4 py-0">
                        {archived ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={<span className="inline-flex">{switchControl}</span>}
                            />
                            <TooltipContent>Archived causes stay disabled. Restore the cause to enable it.</TooltipContent>
                          </Tooltip>
                        ) : (
                          switchControl
                        )}
                      </TableCell>

                      <TableCell className="h-12 px-4 py-0 text-muted-foreground">
                        {formatDate(item?.createdAt)}
                      </TableCell>

                      <TableCell className="relative sticky right-0 z-10 h-12 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                        <CauseRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TooltipProvider>
      </div>

      {pagination && total > 0 ? (
        <AdminTablePagination
          page={page}
          totalPages={totalPages}
          hasPrev={page > 1}
          hasNext={page < totalPages}
          onPrev={onPrevPage}
          onNext={onNextPage}
          summary={
            <>
              Showing <span className="font-medium text-foreground">{start} - {end}</span> of{" "}
              <span className="font-medium text-foreground">{total}</span> causes
            </>
          }
        />
      ) : null}
    </div>
  );
};

export default CausesTable;
