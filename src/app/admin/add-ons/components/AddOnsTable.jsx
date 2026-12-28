"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { formatCurrency } from "@/utils/helpers";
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
import AddOnRowActions from "./AddOnRowActions";
import AddOnStatusPill from "./AddOnStatusPill";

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

function pricingSummary(pricing) {
  const type = String(pricing?.type || "").toLowerCase();
  if (type !== "formula") return { label: "Fixed", detail: "" };
  const formula = String(pricing?.formula || "").trim();
  const inputs = Array.isArray(pricing?.inputs) ? pricing.inputs.length : 0;
  return { label: "Formula", detail: formula || `${inputs} variable${inputs === 1 ? "" : "s"}` };
}

function AddOnsEmptyState({ hasActiveFilters, onClearFilters, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <p className="text-base font-semibold text-foreground">
        {hasActiveFilters ? "No add-ons found" : "No add-ons yet"}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {hasActiveFilters
          ? "No add-ons match these filters."
          : "Create your first donation add-on to get started."}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {hasActiveFilters ? (
          <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
            Clear filters
          </Button>
        ) : null}
        {onCreate ? (
          <Button type="button" size="sm" onClick={onCreate}>
            Create add-on
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function AddOnMobileCard({ item, togglingId, onEdit, onArchive, onRestore, handleToggle }) {
  const archived = String(item?.status || "").toLowerCase() === "archived";
  const toggling = togglingId === item?.id;
  const pricing = pricingSummary(item?.pricing);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
            {item?.iconEmoji || "🎁"}
          </div>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onEdit?.(item)}
              className="block w-full break-words text-left text-sm font-semibold text-foreground underline decoration-muted-foreground/40 underline-offset-2"
            >
              {item?.addonName || "—"}
            </button>
            {item?.shortDescription ? (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.shortDescription}</p>
            ) : null}
          </div>
        </div>
        <AddOnRowActions
          item={item}
          onEdit={onEdit}
          onArchive={onArchive}
          onRestore={onRestore}
          triggerClassName="size-9"
        />
      </div>

      <div>
        <div className="text-xs text-muted-foreground">Amount (USD)</div>
        <div className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
          {formatCurrency(Number(item?.amount || 0))}
        </div>
        {item?.amountFieldLabel ? (
          <div className="mt-0.5 text-xs text-muted-foreground">{item.amountFieldLabel}</div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <div className="text-muted-foreground">Fund</div>
          <Badge variant="secondary" className="mt-1 font-mono">{item?.fundCode || "—"}</Badge>
        </div>
        <div className="text-right">
          <div className="text-muted-foreground">Designation</div>
          <div className="mt-1 font-medium text-foreground">{item?.designationCode || "General"}</div>
        </div>
      </div>

      <div>
        <div className="text-xs text-muted-foreground">Pricing</div>
        <div className="mt-0.5 text-sm text-foreground">{pricing.label}</div>
        {pricing.detail ? (
          <div className="mt-0.5 line-clamp-2 break-words font-mono text-xs text-muted-foreground">
            {pricing.detail}
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <AddOnStatusPill status={item?.status} />
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Enabled</span>
          <Switch
            checked={Boolean(item?.enabled)}
            disabled={archived || toggling}
            onCheckedChange={(next) => handleToggle(item, next)}
            aria-label={
              archived
                ? `${item?.addonName || "Add-on"} is archived and must be restored before enabling`
                : `${item?.enabled ? "Disable" : "Enable"} ${item?.addonName || "add-on"}`
            }
          />
        </div>
      </div>

      <div className="text-xs text-muted-foreground">Created {formatDate(item?.createdAt)}</div>
      {archived ? (
        <p className="text-xs text-muted-foreground">Restore the add-on before enabling it.</p>
      ) : null}
    </div>
  );
}

const AddOnsTable = ({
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
              <AddOnMobileCard
                key={item?.id || item?.addonName}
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
                className={`${tableColumnClass("addons")} min-w-[760px]`}
              >
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <SortableHead label="Add-on" field="addonName" sort={sort} order={order} onSort={onSort} />
                    <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Amount (USD)</TableHead>
                    <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Fund / Designation</TableHead>
                    <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Pricing</TableHead>
                    <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Status</TableHead>
                    <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">
                      <Tooltip>
                        <TooltipTrigger render={<span tabIndex={0} className="cursor-help">Enabled</span>} />
                        <TooltipContent>
                          Enabled add-ons are available in forms. Add-ons used by active forms cannot be disabled.
                        </TooltipContent>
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
                        <TableCell colSpan={8} className="h-14 px-4 py-2">
                          <Skeleton className="h-6 w-full rounded-md" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    rows.map((item) => {
                      const archived = String(item?.status || "").toLowerCase() === "archived";
                      const toggling = togglingId === item?.id;
                      const pricing = pricingSummary(item?.pricing);
                      const switchControl = (
                        <Switch
                          checked={Boolean(item?.enabled)}
                          disabled={archived || toggling}
                          onCheckedChange={(next) => handleToggle(item, next)}
                          aria-label={
                            archived
                              ? `${item?.addonName || "Add-on"} is archived and must be restored before enabling`
                              : `${item?.enabled ? "Disable" : "Enable"} ${item?.addonName || "add-on"}`
                          }
                        />
                      );

                      return (
                        <TableRow key={item?.id || item?.addonName} className="group hover:bg-muted/50">
                          <TableCell className="h-14 w-[260px] max-w-[260px] px-4 py-0 xl:w-[320px] xl:max-w-[320px]">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-lg">
                                {item?.iconEmoji || "🎁"}
                              </div>
                              <div className="min-w-0">
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <button
                                        type="button"
                                        onClick={() => onEdit?.(item)}
                                        className="block max-w-full truncate text-left font-medium text-foreground group-hover:underline"
                                      >
                                        {item?.addonName || "—"}
                                      </button>
                                    }
                                  />
                                  <TooltipContent>{item?.addonName || "—"}</TooltipContent>
                                </Tooltip>
                                {item?.shortDescription ? (
                                  <Tooltip>
                                    <TooltipTrigger
                                      render={<div className="truncate text-xs text-muted-foreground">{item.shortDescription}</div>}
                                    />
                                    <TooltipContent>{item.shortDescription}</TooltipContent>
                                  </Tooltip>
                                ) : null}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0 text-right">
                            <div className="font-semibold tabular-nums text-foreground">{formatCurrency(Number(item?.amount || 0))}</div>
                            {item?.amountFieldLabel ? <div className="mt-1 text-xs text-muted-foreground">{item.amountFieldLabel}</div> : null}
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0">
                            <div className="font-mono text-xs text-foreground">{item?.fundCode || "—"}</div>
                            <div className="mt-1 text-xs text-muted-foreground">{item?.designationCode || "General"}</div>
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0">
                            <div className="text-sm text-foreground">{pricing.label}</div>
                            {pricing.detail ? (
                              <Tooltip>
                                <TooltipTrigger
                                  render={<div className="mt-0.5 max-w-[140px] truncate font-mono text-xs text-muted-foreground xl:max-w-[180px]">{pricing.detail}</div>}
                                />
                                <TooltipContent>{pricing.detail}</TooltipContent>
                              </Tooltip>
                            ) : null}
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0">
                            <AddOnStatusPill status={item?.status} />
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0">
                            {archived ? (
                              <Tooltip>
                                <TooltipTrigger render={<span className="inline-flex">{switchControl}</span>} />
                                <TooltipContent>Restore the add-on before enabling it.</TooltipContent>
                              </Tooltip>
                            ) : (
                              switchControl
                            )}
                          </TableCell>

                          <TableCell className="h-14 px-4 py-0 text-muted-foreground">
                            {formatDate(item?.createdAt)}
                          </TableCell>

                          <TableCell className="relative sticky right-0 z-10 h-14 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-foreground/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                            <AddOnRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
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
          <AddOnsEmptyState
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
          summary={<PaginationSummary page={page} limit={limit} total={total} label="add-ons" />}
          pageSize={limit}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
  );
};

export default AddOnsTable;
