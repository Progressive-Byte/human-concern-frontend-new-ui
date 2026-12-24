"use client";

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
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
import CategoryRowActions from "./CategoryRowActions";
import CategoryStatusPill from "./CategoryStatusPill";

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

function PaginationBar({ pagination, onPrev, onNext }) {
  if (!pagination) return null;

  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 10);
  const total = Number(pagination?.total || 0);
  const totalPages = Number(pagination?.totalPages || 1);

  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">
          {start} - {end} of {total}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onPrev}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>

          <span className="grid size-7 place-items-center rounded border border-border text-xs font-medium text-foreground">
            {page}
          </span>

          <Button
            variant="outline"
            size="icon-xs"
            className="size-7"
            onClick={onNext}
            disabled={page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <span className="text-sm text-muted-foreground">Page size: {limit}</span>
    </div>
  );
}

const CategoriesTable = ({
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
      <TooltipProvider delay={100}>
        <Table className={`${tableColumnClass("categories")} min-w-[720px]`}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortableHead label="Category" field="name" sort={sort} order={order} onSort={onSort} />
              <SortableHead label="Key" field="key" sort={sort} order={order} onSort={onSort} />
              <SortableHead label="Status" field="status" sort={sort} order={order} onSort={onSort} />
              <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">
                <Tooltip>
                  <TooltipTrigger render={<span tabIndex={0} className="cursor-help">Enabled</span>} />
                  <TooltipContent>Enabled categories are available in forms. Categories used by active forms cannot be disabled.</TooltipContent>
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
                  <TableCell colSpan={6} className="h-11 px-4 py-2">
                    <Skeleton className="h-6 w-full rounded-md" />
                  </TableCell>
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="h-[240px] px-4 py-0 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-base font-semibold text-foreground">
                      {hasActiveFilters ? "No categories found" : "No categories yet"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {hasActiveFilters
                        ? "No categories match these filters."
                        : "Create your first campaign category to get started."}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {hasActiveFilters ? (
                        <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                          Clear filters
                        </Button>
                      ) : null}
                      {onCreate ? (
                        <Button type="button" size="sm" onClick={onCreate}>
                          Create Category
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((item) => (
                <TableRow key={item?.id || item?.name} className="group hover:bg-muted/50">
                  <TableCell className="h-11 max-w-[360px] px-4 py-0">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            onClick={() => onEdit?.(item)}
                            className="block max-w-full truncate text-left font-medium text-foreground group-hover:underline"
                          >
                            {item?.name || "—"}
                          </button>
                        }
                      />
                      <TooltipContent>{item?.name || "—"}</TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0 font-mono text-xs text-muted-foreground">
                    {item?.key || "—"}
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0">
                    <CategoryStatusPill status={item?.status} />
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0">
                    {(() => {
                      const archived = String(item?.status || "").toLowerCase() === "archived";
                      const toggling = togglingId === item?.id;
                      const control = (
                        <Switch
                          checked={Boolean(item?.enabled)}
                          disabled={archived || toggling}
                          onCheckedChange={(next) => handleToggle(item, next)}
                          aria-label={
                            archived
                              ? `${item?.name || "Category"} is archived and must be restored before enabling`
                              : `${item?.enabled ? "Disable" : "Enable"} ${item?.name || "category"}`
                          }
                        />
                      );
                      return archived ? (
                        <Tooltip>
                          <TooltipTrigger render={<span className="inline-flex">{control}</span>} />
                          <TooltipContent>Restore the category before enabling it.</TooltipContent>
                        </Tooltip>
                      ) : control;
                    })()}
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">
                    {formatDate(item?.createdAt)}
                  </TableCell>
                  <TableCell className="relative sticky right-0 z-10 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                    <CategoryRowActions item={item} onEdit={onEdit} onArchive={onArchive} onRestore={onRestore} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TooltipProvider>

      <PaginationBar pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
    </div>
  );
};

export default CategoriesTable;
