"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, ChevronUp, ChevronsUpDown, Info } from "lucide-react";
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

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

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

function GoalProgressCell({ item, rowCurrency }) {
  const percent = item?.progressPercent;
  const hasPercent = percent !== null && percent !== undefined && !Number.isNaN(Number(percent));
  const goalAmount = Number(item?.goalAmount || 0);
  const formGoal = Number(item?.formGoal || 0);

  if (!hasPercent) {
    return <span className="text-xs text-muted-foreground">No goal</span>;
  }

  const target = goalAmount > 0
    ? formatCurrency(goalAmount, rowCurrency)
    : formGoal > 0
      ? `${formatCurrency(formGoal, rowCurrency)} forms goal`
      : "";

  return (
    <div className="min-w-[160px] space-y-1.5">
      <div className="flex items-center gap-2.5">
        <div className="w-[110px]">
          <ProgressBar value={Number(percent)} />
        </div>
        <span className="text-xs font-semibold tabular-nums text-foreground">{Number(percent)}%</span>
      </div>
      {target ? <div className="text-xs text-muted-foreground">of {target}</div> : null}
    </div>
  );
}

function CampaignsEmptyState({ hasActiveFilters, onClearFilters, onCreate }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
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
  );
}

function CampaignMobileCard({ item, currency, onEdit, onRefresh }) {
  const rowCurrency = String(item?.currency || currency || "USD");
  const raisedParts = Array.isArray(item?.raisedByCurrency) && item.raisedByCurrency.length
    ? [...item.raisedByCurrency].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
    : [{ currency: rowCurrency, amount: Number(item?.raisedAmount || 0) }];
  const publishedAt = item?.publishedAt;

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/campaigns/${item?.id}`}
            className="flex items-start gap-1 text-sm font-semibold text-foreground"
          >
            <span className="min-w-0 break-words underline decoration-muted-foreground/40 underline-offset-2">
              {item?.name || "—"}
            </span>
            <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <StatusPill status={item?.status} />
            {item?.ended ? (
              <Badge variant="outline" className="border-border bg-muted text-muted-foreground">
                Ended
              </Badge>
            ) : null}
          </div>
        </div>
        <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} showView={false} />
      </div>

      <div className="space-y-2">
        <div>
          <div className="text-xs text-muted-foreground">Raised</div>
          <div className="mt-1 flex flex-col gap-0.5 text-sm font-semibold tabular-nums text-foreground">
            {raisedParts.map((part, index) => (
              <span key={`${part.currency}-${index}`}>
                {formatCurrency(part.amount, part.currency || rowCurrency)}
              </span>
            ))}
          </div>
        </div>
        <GoalProgressCell item={item} rowCurrency={rowCurrency} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <div className="text-muted-foreground">Unique Donors</div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">
            {Number(item?.donorsCount || 0).toLocaleString()}
          </div>
        </div>
        <div className="text-right">
          <div className="text-muted-foreground">Created</div>
          <div className="mt-1 text-sm font-medium text-foreground">{formatDate(item?.createdAt)}</div>
        </div>
      </div>

      {publishedAt ? (
        <div className="text-xs text-muted-foreground">Published {formatDate(publishedAt)}</div>
      ) : null}
    </div>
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
  onPageChange,
  onPageSizeChange,
  onEdit,
  onRefresh,
}) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <div className="space-y-4">
      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {[0, 1, 2].map((index) => (
              <div key={index} className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-4 w-1/3 rounded-md" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-xl bg-card p-2">
            <CampaignsEmptyState
              hasActiveFilters={hasActiveFilters}
              onClearFilters={onClearFilters}
              onCreate={onCreate}
            />
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {rows.map((item) => (
              <CampaignMobileCard
                key={item?.id || item?.slug || item?.name}
                item={item}
                currency={currency}
                onEdit={onEdit}
                onRefresh={onRefresh}
              />
            ))}
          </div>
        )}
      </div>

      <div className="hidden sm:block">
      <TooltipProvider delay={100}>
        <div className="overflow-hidden rounded-xl bg-card/40 p-1">
          <Table
            containerClassName="hc-table-scroll"
            className={`${tableColumnClass("campaigns")} min-w-[860px]`}
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortableHead label="Campaign" field="name" sort={sort} order={order} onSort={onSort} />
                <SortableHead label="Status" field="status" sort={sort} order={order} onSort={onSort} />
                <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Campaign Goal</TableHead>
                <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Forms Goal</TableHead>
                <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Raised</TableHead>
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span tabIndex={0} className="inline-flex cursor-help items-center gap-1">
                          Goal Progress
                          <Info className="size-3.5 text-muted-foreground" />
                        </span>
                      }
                    />
                    <TooltipContent>
                      Uses Campaign Goal; if no campaign goal is set, Forms Goal is used.
                    </TooltipContent>
                  </Tooltip>
                </TableHead>
                <TableHead className="h-11 px-4 text-right text-xs font-semibold text-foreground">Unique Donors</TableHead>
                <SortableHead label="Created On" field="createdAt" sort={sort} order={order} onSort={onSort} />
                <TableHead className="h-11 px-4 text-xs font-semibold text-foreground">Published On</TableHead>
                <TableHead className="relative sticky right-0 z-20 h-11 w-[52px] min-w-[52px] max-w-[52px] border-l border-border px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-foreground/10 before:to-transparent text-right lg:w-10 lg:min-w-[40px] lg:max-w-[40px]">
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
                  const publishedAt = item?.publishedAt;
                  const rowCurrency = String(item?.currency || currency || "USD");
                  const raisedParts = Array.isArray(item?.raisedByCurrency) && item.raisedByCurrency.length
                    ? [...item.raisedByCurrency].sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
                    : [{ currency: rowCurrency, amount: Number(item?.raisedAmount || 0) }];

                  return (
                    <TableRow key={item?.id || item?.slug || item?.name} className="group hover:bg-muted/50">
                      <TableCell className="h-14 w-[240px] max-w-[240px] px-4 py-2 lg:w-[300px] lg:max-w-[300px]">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Link
                                href={`/admin/campaigns/${item?.id}`}
                                className="block truncate text-sm font-medium text-foreground group-hover:underline"
                              >
                                {item?.name || "—"}
                              </Link>
                            }
                          />
                          <TooltipContent>{item?.name || "—"}</TooltipContent>
                        </Tooltip>
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0">
                        <div className="flex flex-wrap items-center gap-1.5">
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

                      <TableCell className="h-14 px-4 py-0 text-right tabular-nums">
                        {Number(item?.goalAmount || 0) > 0 ? (
                          formatCurrency(item.goalAmount, rowCurrency)
                        ) : (
                          <span className="text-xs text-muted-foreground">No goal</span>
                        )}
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0 text-right tabular-nums">
                        {Number(item?.formGoal || 0) > 0 ? (
                          formatCurrency(item.formGoal, rowCurrency)
                        ) : (
                          <span className="text-xs text-muted-foreground">No goal</span>
                        )}
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0 text-right tabular-nums">
                        <div className="flex flex-col items-end gap-0.5 text-sm">
                          {raisedParts.slice(0, 2).map((part, index) => (
                            <span key={`${part.currency}-${index}`}>
                              {formatCurrency(part.amount, part.currency || rowCurrency)}
                            </span>
                          ))}
                          {raisedParts.length > 2 ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <span tabIndex={0} className="cursor-help text-xs text-muted-foreground">
                                    +{raisedParts.length - 2} more
                                  </span>
                                }
                              />
                              <TooltipContent>
                                <div className="flex flex-col gap-0.5">
                                  {raisedParts.slice(2).map((part, index) => (
                                    <span key={`${part.currency}-${index}`}>
                                      {formatCurrency(part.amount, part.currency || rowCurrency)}
                                    </span>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          ) : null}
                        </div>
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0">
                        <GoalProgressCell item={item} rowCurrency={rowCurrency} />
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0 text-right tabular-nums">
                        {Number(item?.donorsCount || 0).toLocaleString()}
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0 text-sm text-muted-foreground">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <span tabIndex={0} className="cursor-help">
                                {formatDate(item?.createdAt)}
                              </span>
                            }
                          />
                          <TooltipContent>
                            Created: {formatDateTime(item?.createdAt)}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>

                      <TableCell className="h-14 px-4 py-0 text-sm text-muted-foreground">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <span tabIndex={0} className="cursor-help">
                                {publishedAt ? formatDate(publishedAt) : "—"}
                              </span>
                            }
                          />
                          <TooltipContent>
                            {publishedAt ? formatDateTime(publishedAt) : "Not published yet"}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>

                      <TableCell className="relative sticky right-0 z-10 h-14 w-[52px] min-w-[52px] max-w-[52px] border-l border-border px-1 before:pointer-events-none before:absolute before:right-full before:top-0 before:-bottom-px before:w-6 before:bg-gradient-to-l before:from-foreground/10 before:to-transparent py-0 text-right group-hover:bg-muted lg:w-10 lg:min-w-[40px] lg:max-w-[40px]">
                        <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </TooltipProvider>
      </div>

      {pagination ? (
        <CampaignsPagination
          pagination={pagination}
          onPrev={onPrevPage}
          onNext={onNextPage}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          disabled={loading}
        />
      ) : null}
    </div>
  );
};

export default CampaignsTable;
