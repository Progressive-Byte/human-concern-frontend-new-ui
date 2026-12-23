"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import { formatCurrency } from "@/utils/helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import ProgressBar from "@/app/admin/components/ProgressBar";
import StatusPill from "./StatusPill";
import CampaignsPagination from "./CampaignsPagination";
import CampaignRowActions from "./CampaignRowActions";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SortableHead({ label, field, align = "left", sort, order, onSort }) {
  const active = sort === field;
  const Icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
  const ariaSort = active ? (order === "asc" ? "ascending" : "descending") : "none";

  return (
    <TableHead
      aria-sort={ariaSort}
      className={align === "right" ? "h-11 px-0 text-right" : "h-11 px-0"}
    >
      <button
        type="button"
        onClick={() => onSort?.(field)}
        className={`flex h-11 w-full items-center gap-1 px-4 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80 ${
          align === "right" ? "justify-end" : "justify-start"
        }`}
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

const CampaignsTable = ({
  items,
  currency = "USD",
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
  onRefresh,
}) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Progress uses Campaign Goal; when no campaign goal is set, Forms Goal is used. Raised amounts stay separate by currency.
      </p>

      <TooltipProvider delay={100}>
        <Table className={`${tableColumnClass("campaigns")} min-w-[1000px]`}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <SortableHead label="Campaign" field="name" sort={sort} order={order} onSort={onSort} />
              <SortableHead label="Status" field="status" sort={sort} order={order} onSort={onSort} />
              <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Campaign Goal</TableHead>
              <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Forms Goal</TableHead>
              <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Raised</TableHead>
              <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Progress</TableHead>
              <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Unique Donors</TableHead>
              <SortableHead label="Created On" field="createdAt" sort={sort} order={order} onSort={onSort} />
              <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Published On</TableHead>
              <TableHead className="relative sticky right-0 z-20 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              [0, 1, 2, 3].map((row) => (
                <TableRow key={row} className="hover:bg-transparent">
                  <TableCell colSpan={10} className="h-11 px-4 py-2">
                    <Skeleton className="h-6 w-full rounded-md" />
                  </TableCell>
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={10} className="h-[260px] px-4 py-0 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-base font-semibold text-foreground">
                      {hasActiveFilters ? "No campaigns found" : "No campaigns yet"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {hasActiveFilters ? "No campaigns match these filters." : "Create your first fundraising campaign to get started."}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {hasActiveFilters ? (
                        <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                          Clear filters
                        </Button>
                      ) : null}
                      {onCreate ? (
                        <Button type="button" size="sm" onClick={onCreate}>
                          Create Campaign
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((item) => {
                const percent = item?.progressPercent;
                const showPercent = percent === null || percent === undefined ? null : Number(percent);
                const publishedAt = item?.publishedAt;
                const rowCurrency = String(item?.currency || currency || "USD");
                const raisedParts = Array.isArray(item?.raisedByCurrency) && item.raisedByCurrency.length
                  ? [...item.raisedByCurrency].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
                  : [{ currency: rowCurrency, amount: Number(item?.raisedAmount || 0) }];

                return (
                  <TableRow key={item?.id || item?.slug || item?.name} className="group hover:bg-muted/50">
                    <TableCell className="h-11 w-[260px] max-w-[260px] px-4 py-0">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Link
                              href={`/admin/campaigns/${item?.id}`}
                              className="block truncate text-sm font-normal text-foreground hover:underline"
                            >
                              {item?.name || "—"}
                            </Link>
                          }
                        />
                        <TooltipContent>{item?.name || "—"}</TooltipContent>
                      </Tooltip>
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0">
                      <div className="flex items-center gap-1.5">
                        <StatusPill status={item?.status} />
                        {item?.ended ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Badge variant="outline" className="border-border bg-muted text-muted-foreground">
                                  Ended
                                </Badge>
                              }
                            />
                            <TooltipContent>All published forms have passed their end date</TooltipContent>
                          </Tooltip>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                      {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                        <span className="text-muted-foreground">No goal set</span>
                      ) : (
                        formatCurrency(item.goalAmount, rowCurrency)
                      )}
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                      {item?.formGoal === null || item?.formGoal === undefined || Number(item.formGoal) <= 0 ? (
                        <span className="text-muted-foreground">No goal set</span>
                      ) : (
                        formatCurrency(item.formGoal, rowCurrency)
                      )}
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                      <div className="flex flex-col items-end gap-0.5">
                        {raisedParts.map((part, index) => (
                          <span key={`${part.currency}-${index}`}>
                            {formatCurrency(part.amount, part.currency || rowCurrency)}
                          </span>
                        ))}
                      </div>
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0">
                      {showPercent === null || Number.isNaN(showPercent) ? (
                        <span className="text-muted-foreground">No goal set</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-[120px]">
                            <ProgressBar value={showPercent} />
                          </div>
                          <div className="text-xs font-semibold text-foreground">{showPercent}%</div>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0 text-right tabular-nums">
                      {Number(item?.donorsCount || 0).toLocaleString()}
                    </TableCell>

                    <TableCell className="h-11 px-4 py-0 text-muted-foreground">{formatDateTime(item?.createdAt)}</TableCell>
                    <TableCell className="h-11 px-4 py-0 text-muted-foreground">{formatDateTime(publishedAt)}</TableCell>

                    <TableCell className="relative sticky right-0 z-10 h-11 w-10 min-w-[40px] max-w-[40px] border-l border-border bg-background px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-black/10 before:to-transparent py-0 text-right group-hover:bg-muted">
                      <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TooltipProvider>

      {pagination ? (
        <CampaignsPagination pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </div>
  );
};

export default CampaignsTable;
