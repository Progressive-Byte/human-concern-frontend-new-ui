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

  return (
    <TooltipProvider delay={100}>
    <div className="space-y-4">
      <Table className={`${tableColumnClass("forms")} min-w-[900px]`}>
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
              action={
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
              }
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
