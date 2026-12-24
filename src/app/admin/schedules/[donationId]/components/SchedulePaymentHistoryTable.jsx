"use client";

import { useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import AdminSelect from "@/app/admin/components/AdminSelect";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import StatusBadge from "@/app/admin/components/StatusBadge";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import CopyIdButton from "./CopyIdButton";

function formatDate(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

function shortId(id) {
  const v = String(id || "");
  if (!v) return "";
  const tail = v.length > 8 ? v.slice(-8) : v;
  return `#${tail}`;
}

function statusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "completed" || s === "succeeded") return "success";
  if (s === "failed") return "danger";
  if (s === "processing" || s === "requires_action") return "info";
  return "muted";
}

function statusLabelFor(status) {
  const s = String(status || "").toLowerCase();
  if (!s) return "";
  const labels = {
    succeeded: "Completed",
    completed: "Completed",
    failed: "Failed",
    refunded: "Refunded",
    processing: "Processing",
    requires_action: "Needs action",
    pending: "Pending",
    skipped: "Skipped",
    cancelled: "Cancelled",
  };
  return labels[s] || s.replace(/_/g, " ");
}

function RowChips({ row }) {
  const chips = [];

  if (row?.displayState === "skipped") chips.push(<StatusBadge key="skipped">Skipped</StatusBadge>);
  else if (row?.scheduled) chips.push(<StatusBadge key="scheduled" tone="info">Scheduled</StatusBadge>);

  if (row?.isMakeUp) chips.push(<StatusBadge key="makeup" tone="warning">Make-up</StatusBadge>);
  if (row?.missed) chips.push(<StatusBadge key="missed" tone="warning">Missed</StatusBadge>);

  if (row?.retried) {
    const label = row.retrying ? `Retried ×${row.retryCount} · retrying` : `Retried ×${row.retryCount}`;
    chips.push(
      <StatusBadge key="retried" tone={row.retrying ? "info" : "muted"}>
        {label}
      </StatusBadge>,
    );
    if (row.retriesExhausted) chips.push(<StatusBadge key="exhausted" tone="danger">Retries exhausted</StatusBadge>);
  }

  return chips.length ? <div className="flex flex-wrap gap-1.5">{chips}</div> : null;
}

const HISTORY_STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "skipped", label: "Skipped" },
  { value: "refunded", label: "Refunded" },
  { value: "missed", label: "Missed" },
];

const SchedulePaymentHistoryTable = ({
  paymentHistory,
  loading = false,
  canRetry = false,
  retryingId = "",
  onRetry,
  openEnded = false,
  pagination = null,
  status = "",
  onStatusChange,
  onPageChange,
  onPageSizeChange,
}) => {
  const rows = Array.isArray(paymentHistory?.items)
    ? paymentHistory.items
    : Array.isArray(paymentHistory)
      ? paymentHistory
      : [];
  const pager = pagination || paymentHistory?.pagination || null;
  const total = Number(pager?.total ?? rows.length);
  const page = Number(pager?.page ?? 1);
  const limit = Number(pager?.limit ?? 20);
  const totalPages = Number(pager?.totalPages ?? pager?.pages ?? 1);
  const currency = String(rows?.[0]?.currency || "USD");

  const [confirmRow, setConfirmRow] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  async function handleConfirm() {
    if (!confirmRow) return;
    const row = confirmRow;
    setConfirmLoading(true);
    try {
      await onRetry?.(row);
    } finally {
      setConfirmLoading(false);
      setConfirmRow(null);
    }
  }

  return (
    <Card className="ring-0">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Payment History</CardTitle>
          <CardDescription>
            Payments recorded for this recurring payment.
            {openEnded
              ? " This is an open-ended recurring payment: it keeps charging every period until cancelled, so only completed payments and the next scheduled one are shown."
              : ""}
          </CardDescription>
        </div>
        <CardAction>
          <AdminSelect
            value={status}
            onChange={(next) => onStatusChange?.(next || "")}
            options={HISTORY_STATUS_OPTIONS}
            ariaLabel="Payment history status"
            className="h-8 w-[145px]"
          />
        </CardAction>
      </CardHeader>
      <CardContent className="p-0">
        <TooltipProvider delay={100}>
        <div className="hc-table-scroll">
        <Table className="min-w-[620px]">
          <TableHeader className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-card">
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Transaction ID</TableHead>
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Paid / Due date</TableHead>
              <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">Amount</TableHead>
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Status</TableHead>
              <AdminTableActionHead width="w-[96px] min-w-[96px] max-w-[96px]" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <AdminTableSkeletonRows colSpan={5} height="h-14" />
            ) : rows.length === 0 ? (
              <AdminTableEmptyRow
                colSpan={5}
                title={status ? "No payments match this filter" : "No payments"}
                description={
                  status
                    ? "Try another status or clear the filter."
                    : "No payments have been recorded yet."
                }
                action={
                  status ? (
                    <Button variant="outline" size="sm" onClick={() => onStatusChange?.("")}>
                      Clear filter
                    </Button>
                  ) : null
                }
              />
            ) : (
              rows.map((t, idx) => {
                const id = String(t?.id || t?.transactionId || "");
                const paidDate = t?.paidAt ? formatDate(t.paidAt) : "";
                const dueDate = t?.dueDate ? formatDate(t.dueDate) : "";
                const date = paidDate || dueDate || formatDate(t?.createdAt || t?.at || null);
                const dateKind = paidDate ? "Paid" : dueDate ? "Due" : "";
                const amount = Number(t?.amount || t?.installmentAmount || 0);
                const cur = String(t?.currency || currency || "USD");
                const rawStatus = String(t?.statusLabel || t?.status || "");
                const statusText = statusLabelFor(rawStatus);
                const busy = retryingId && String(retryingId) === id;
                const showRetry = canRetry && t?.canRetry;

                return (
                  <TableRow key={id || `${idx}-${date}`} className="group hover:bg-muted/50">
                    <TableCell className="h-14 px-3 py-0">
                      {id ? (
                        <div className="flex items-center gap-1">
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <span className="inline-flex" tabIndex={0}>
                                  <Badge variant="outline" className="font-mono text-xs">
                                    {shortId(id)}
                                  </Badge>
                                </span>
                              }
                            />
                            <TooltipContent>{id}</TooltipContent>
                          </Tooltip>
                          <CopyIdButton value={id} label="transaction ID" />
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="h-14 whitespace-nowrap px-3 py-0 text-muted-foreground">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <div
                              tabIndex={0}
                              className="inline-block focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            >
                              <div>{date || "—"}</div>
                              {dateKind ? (
                                <div className="text-[11px] text-muted-foreground/80">{dateKind}</div>
                              ) : null}
                            </div>
                          }
                        />
                        <TooltipContent>
                          {paidDate
                            ? `Paid: ${paidDate}${dueDate && dueDate !== paidDate ? ` · Due: ${dueDate}` : ""}`
                            : dueDate
                              ? `Due: ${dueDate}`
                              : "No date recorded"}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="h-14 px-3 py-0 text-right font-semibold tabular-nums">
                      {formatCurrency(amount, cur)}
                    </TableCell>
                    <TableCell className="h-14 px-3 py-0">
                      <div className="flex flex-col items-start gap-1.5">
                        {statusText ? <StatusBadge tone={statusTone(rawStatus)}>{statusText}</StatusBadge> : null}
                        <RowChips row={t} />
                      </div>
                    </TableCell>
                    <AdminTableActionCell height="h-14" width="w-[96px] min-w-[96px] max-w-[96px]">
                      {showRetry ? (
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirmRow(t)}>
                          {busy ? "Queuing..." : "Retry"}
                        </Button>
                      ) : null}
                    </AdminTableActionCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </div>
        </TooltipProvider>

        {total > 0 ? (
          <div className="px-4 pb-4 pt-3">
            <AdminTablePagination
              page={page}
              totalPages={totalPages}
              onPrev={() => onPageChange?.(Math.max(1, page - 1))}
              onNext={() => onPageChange?.(Math.min(totalPages, page + 1))}
              onPageChange={(next) => onPageChange?.(next)}
              onPageSizeChange={(next) => onPageSizeChange?.(Number(next || 20))}
              pageSize={limit}
              disabled={loading}
              summary={<PaginationSummary page={page} limit={limit} total={total} label="payments" />}
            />
          </div>
        ) : null}
      </CardContent>

      <ConfirmDialog
        open={Boolean(confirmRow)}
        title="Retry this payment?"
        description="This queues an immediate charge attempt. A payment can only be retried once per minute."
        confirmText="Retry payment"
        loading={confirmLoading}
        onClose={() => setConfirmRow(null)}
        onConfirm={handleConfirm}
      />
    </Card>
  );
};

export default SchedulePaymentHistoryTable;
