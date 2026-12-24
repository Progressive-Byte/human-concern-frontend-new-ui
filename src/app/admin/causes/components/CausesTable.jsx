"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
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

function CausesEmptyState({ hasActiveFilters, onClearFilters, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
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
  );
}

function CauseMobileCard({ item, togglingId, onEdit, onArchive, onRestore, handleToggle }) {
  const archived = String(item?.status || "").toLowerCase() === "archived";
  const toggling = togglingId === item?.id;

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
            {item?.icon || "❤️"}
          </div>
          <button
            type="button"
            onClick={() => onEdit?.(item)}
            className="block min-w-0 flex-1 break-words text-left text-sm font-semibold text-foreground underline decoration-muted-foreground/40 underline-offset-2"
          >
            {item?.name || "—"}
          </button>
        </div>
        <CauseRowActions
          item={item}
          onEdit={onEdit}
          onArchive={onArchive}
          onRestore={onRestore}
          triggerClassName="size-9"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary" className="font-mono">{item?.fundCode || "—"}</Badge>
        <CauseStatusPill status={item?.status} />
        <Badge
          variant={item?.zakatEligible ? "secondary" : "outline"}
          className={item?.zakatEligible ? "" : "text-muted-foreground"}
        >
          Zakat: {item?.zakatEligible ? "Yes" : "No"}
        </Badge>
      </div>

      <p className={`text-xs text-muted-foreground ${item?.description ? "line-clamp-2" : ""}`}>
        {item?.description || "No description recorded."}
      </p>

      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-muted-foreground">Created {formatDate(item?.createdAt)}</div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Enabled</span>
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
        </div>
      </div>

      {archived ? (
        <p className="text-xs text-muted-foreground">Restore the cause before enabling it.</p>
      ) : null}
    </div>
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
  onPageChange,
  onPageSizeChange,
  onEdit,
  onToggleEnabled,
  onArchive,
  onRestore,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const [togglingId, setTogglingId] = useState(null);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 15);
  const total = Number(pagination?.total || 0);
  const totalPages = Number(pagination?.totalPages || 1);
  const showEmpty = !loading && rows.length === 0;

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
      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : !showEmpty ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {rows.map((item) => (
              <CauseMobileCard
                key={item?.id || item?.name}
                item={item}
                togglingId={togglingId}
                onEdit={onEdit}
                onArchive={onArchive}
                onRestore={onRestore}
                handleToggle={handleToggle}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="hidden sm:block">
        {!showEmpty ? (
          <div className="overflow-hidden rounded-xl bg-card/40 p-1">
            <TooltipProvider delay={100}>
              <Table
                containerClassName="hc-table-scroll"
                className={`${tableColumnClass("causes")} min-w-[760px]`}
              >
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
                    <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-foreground/10 before:to-transparent text-right">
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
                          <TableCell className="h-12 w-[220px] max-w-[220px] px-4 py-0 xl:w-[280px] xl:max-w-[280px]">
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

                          <TableCell className="h-12 w-[240px] max-w-[240px] px-4 py-0 text-muted-foreground xl:w-[320px] xl:max-w-[320px]">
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

                          <TableCell className="relative sticky right-0 z-10 h-12 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-foreground/10 before:to-transparent py-0 text-right group-hover:bg-muted">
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
        ) : null}
      </div>

      {showEmpty ? (
        <div className="rounded-xl bg-card p-2">
          <CausesEmptyState
            hasActiveFilters={hasActiveFilters}
            onClearFilters={onClearFilters}
            onCreate={onCreate}
          />
        </div>
      ) : null}

      {total > 0 ? (
        <AdminTablePagination
          page={page}
          totalPages={totalPages}
          hasPrev={page > 1}
          hasNext={page < totalPages}
          onPrev={onPrevPage}
          onNext={onNextPage}
          onPageChange={onPageChange}
          disabled={loading}
          summary={<PaginationSummary page={page} limit={limit} total={total} label="causes" />}
          pageSize={limit}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
  );
};

export default CausesTable;
