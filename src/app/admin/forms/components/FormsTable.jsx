"use client";

import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { useRouter } from "next/navigation";
import { formatCurrency } from "@/utils/helpers";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ProgressBar from "@/app/admin/components/ProgressBar";
import StatusPill from "./StatusPill";
import StatusBadge from "@/app/admin/components/StatusBadge";
import FormRowActions from "./FormRowActions";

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

function safeDisplayName(item) {
  return item?.basics?.public?.displayName || item?.public?.displayName || item?.name || "—";
}

function getCampaignType(item) {
  return String(item?.basics?.public?.campaignType || item?.public?.campaignType || "").trim().toLowerCase();
}

function getFeatured(item) {
  return Boolean(item?.basics?.public?.featured || item?.public?.featured);
}

function labelCampaignType(value) {
  if (value === "ongoing") return "Ongoing";
  if (value === "seasonal") return "Seasonal";
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
}

function getFormKind(item) {
  // Rows saved before the field existed have no value and behave as complex.
  return item?.formKind === "simple" ? "simple" : "complex";
}

function computeCompletionPercent(item) {
  const sections = item?.sectionsCompleted || {};
  // A simple form only has three things to fill in: name, amounts and purposes.
  const keys =
    getFormKind(item) === "simple"
      ? ["basics", "goalsDates", "causes"]
      : ["basics", "goalsDates", "causes", "objectives", "addons", "media"];

  const total = keys.length;
  const filled = keys.filter((k) => Boolean(sections?.[k])).length;
  return Math.round((filled / total) * 100);
}

function FormMobileCard({ item, onOpen, onRefresh, campaignIdFilter }) {
  const displayName = safeDisplayName(item);
  const formKind = getFormKind(item);
  const status = item?.status || "draft";
  const currency = item?.currency || "USD";
  const goal = Number(item?.goalAmount || 0);
  const raised = Number(item?.raisedAmount || 0);
  const completion = computeCompletionPercent(item);
  const goalPercent = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
  const fundCode = item?.basics?.internal?.fundCode || item?.internal?.fundCode || "";
  const designation = item?.basics?.internal?.designation || item?.internal?.designation || "";
  const publishedAt = item?.publishedAt;

  const metaParts = [];
  if (fundCode) metaParts.push(`Fund ${fundCode}`);
  if (designation) metaParts.push(`Designation ${designation}`);
  if (publishedAt) metaParts.push(`Published ${formatDateTime(publishedAt)}`);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen?.(item)}
            className="block break-words text-left font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2"
          >
            {displayName}
          </button>
        </div>
        <FormRowActions item={item} onRefresh={onRefresh} campaignIdFilter={campaignIdFilter} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <StatusPill status={status} />
        <Badge variant="secondary">{formKind === "simple" ? "Simple" : "Complex"}</Badge>
        {status === "published" && item?.hasSimpleDraft ? (
          <StatusBadge tone="warning">
            <span className="mr-1 inline-block size-1.5 rounded-full bg-current" />
            Unpublished changes
          </StatusBadge>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-xs text-muted-foreground">Raised</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(raised, currency)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Goal</div>
          <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
            {goal > 0 ? formatCurrency(goal, currency) : "No target"}
          </div>
        </div>
      </div>

      {goal > 0 ? (
        <div>
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>Raised vs goal</span>
            <span className="tabular-nums">{goalPercent}%</span>
          </div>
          <ProgressBar value={goalPercent} className="mt-1" />
        </div>
      ) : null}

      <div>
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>Completion</span>
          <span className="tabular-nums">{completion}%</span>
        </div>
        <ProgressBar value={completion} className="mt-1" />
      </div>

      {metaParts.length ? (
        <div className="text-xs text-muted-foreground">{metaParts.join(" · ")}</div>
      ) : null}
    </div>
  );
}


const FormsTable = ({ items, loading, pagination, campaignIdFilter = "", hasActiveFilters = false, onClearFilters, onCreate, onPrevPage, onNextPage, onPageChange, onPageSizeChange, onRefresh }) => {
  const rows = Array.isArray(items) ? items : [];
  const router = useRouter();
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 10);
  const total = Number(pagination?.total || 0);
  const totalPages = Math.max(1, Number(pagination?.totalPages || Math.ceil(total / Math.max(1, limit))));

  /*
    Opening the form from its name is what an admin reaches for first. It goes to the same editor
    the row's Edit action uses: the simple editor for a simple form, the wizard otherwise.
  */
  function openForm(item) {
    const id = item?.id || item?.formId || item?._id;
    if (!id) return;
    const cid = String(item?.campaignId || item?.campaign?._id || item?.campaign?.id || campaignIdFilter || "").trim();
    if (!cid) return;

    const kind = getFormKind(item);
    router.push(
      `/admin/forms/${encodeURIComponent(String(id))}?campaignId=${encodeURIComponent(cid)}&formId=${encodeURIComponent(String(id))}&formKind=${kind}`
    );
  }

  const emptyAction = (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {hasActiveFilters && onClearFilters ? (
        <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
          Clear filters
        </Button>
      ) : null}
      {onCreate ? (
        <Button type="button" size="sm" onClick={onCreate}>
          New form
        </Button>
      ) : null}
    </div>
  );

  return (
    <TooltipProvider delay={100}>
    <div className="space-y-4">
      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-4 w-1/3 rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border border-dashed bg-card px-5 py-10">
            <EmptyHeader>
              <EmptyTitle>{hasActiveFilters ? "No forms found" : "No forms yet"}</EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters
                  ? "No forms match these filters."
                  : "Create a simple or complex form for this campaign."}
              </EmptyDescription>
            </EmptyHeader>
            {emptyAction}
          </Empty>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {rows.map((item) => (
              <FormMobileCard
                key={item?.id || item?.formId || item?._id || safeDisplayName(item)}
                item={item}
                onOpen={openForm}
                onRefresh={onRefresh}
                campaignIdFilter={campaignIdFilter}
              />
            ))}
          </div>
        )}
      </div>

      <div className="hidden sm:block">
        <Table containerClassName="hc-table-scroll" className={`${tableColumnClass("forms")} min-w-[900px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Form</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <TableHead className={tableHeadClass}>Type</TableHead>
            <TableHead className={tableHeadRightClass}>Form Goal</TableHead>
            <TableHead className={tableHeadRightClass}>Raised</TableHead>
            <TableHead className={tableHeadClass}>Completion</TableHead>
            <TableHead className={tableHeadClass}>Fund Code</TableHead>
            <TableHead className={tableHeadClass}>Designation</TableHead>
            <TableHead className={tableHeadClass}>Published On</TableHead>
            <AdminTableActionHead height="h-16" />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={10} height="h-16" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={10}
              title={hasActiveFilters ? "No forms found" : "No forms yet"}
              description={
                hasActiveFilters
                  ? "No forms match these filters."
                  : "Create a simple or complex form for this campaign."
              }
              action={emptyAction}
            />
          ) : (
            rows.map((item) => {
              const id = item?.id || item?.formId || item?._id;
              const fundCode = item?.basics?.internal?.fundCode || item?.internal?.fundCode || "—";
              const designation = item?.basics?.internal?.designation || item?.internal?.designation || "—";
              const status = item?.status || "draft";
              const campaignType = getCampaignType(item);
              const featured = getFeatured(item);
              const formKind = getFormKind(item);
              const completion = computeCompletionPercent(item);
              const publishedAt = item?.publishedAt;

              return (
                <TableRow key={id || safeDisplayName(item)} className="group hover:bg-muted/50">
                  <TableCell className="h-16 max-w-[300px] px-4 py-0">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <button
                            type="button"
                            onClick={() => openForm(item)}
                            className="block max-w-full truncate text-left font-medium text-foreground group-hover:underline"
                          >
                            {safeDisplayName(item)}
                          </button>
                        }
                      />
                      <TooltipContent>{safeDisplayName(item)}</TooltipContent>
                    </Tooltip>
                    <div className="truncate text-xs text-muted-foreground">
                      {formKind === "simple"
                        ? "Amounts and purposes"
                        : `${labelCampaignType(campaignType)} • ${featured ? "Featured" : "Not featured"}`}
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusPill status={status} />
                      {status === "published" && item?.hasSimpleDraft ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <StatusBadge tone="warning" className="cursor-help">
                                <span className="mr-1 inline-block size-1.5 rounded-full bg-current" />
                                Unpublished changes
                              </StatusBadge>
                            }
                          />
                          <TooltipContent>The published version is live. A newer draft is saved but not published.</TooltipContent>
                        </Tooltip>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    <Badge variant="secondary">{formKind === "simple" ? "Simple" : "Complex"}</Badge>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0 text-right">
                    {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                      <span className="text-muted-foreground">No target set</span>
                    ) : (
                      formatCurrency(item.goalAmount, item?.currency || "USD")
                    )}
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0 text-right">
                    {formatCurrency(item?.raisedAmount || 0, item?.currency || "USD")}
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    <div className="flex items-center gap-3">
                      <ProgressBar value={completion} className="w-[100px]" />
                      <div className="text-xs font-semibold text-foreground">{completion}%</div>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">{String(fundCode)}</TableCell>
                  <TableCell className="h-16 max-w-[180px] px-4 py-0">
                    <Tooltip>
                      <TooltipTrigger
                        render={<div className="truncate">{String(designation)}</div>}
                      />
                      <TooltipContent>{String(designation)}</TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="h-16 px-4 py-0">{formatDateTime(publishedAt)}</TableCell>

                  <AdminTableActionCell height="h-16">
                    <FormRowActions item={item} onRefresh={onRefresh} campaignIdFilter={campaignIdFilter} />
                  </AdminTableActionCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      </div>

      {pagination && total > 0 ? (
        <AdminTablePagination
          page={page}
          totalPages={totalPages}
          onPrev={onPrevPage}
          onNext={onNextPage}
          onPageChange={onPageChange}
          disabled={loading}
          summary={<PaginationSummary page={page} limit={limit} total={total} label="forms" />}
          pageSize={limit}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
    </TooltipProvider>
  );
};

export default FormsTable;
