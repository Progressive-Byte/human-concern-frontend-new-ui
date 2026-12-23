"use client";

import { useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import StatusBadge from "@/app/admin/components/StatusBadge";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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

const SchedulePaymentHistoryTable = ({
  paymentHistory,
  loading = false,
  canRetry = false,
  retryingId = "",
  onRetry,
  openEnded = false,
}) => {
  const rows = Array.isArray(paymentHistory?.items)
    ? paymentHistory.items
    : Array.isArray(paymentHistory)
      ? paymentHistory
      : [];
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
      <CardHeader>
        <CardTitle>Payment history</CardTitle>
        <CardDescription>
          Payments recorded for this recurring payment.
          {openEnded
            ? " This is an open-ended recurring payment: it keeps charging every period until cancelled, so only completed payments and the next scheduled one are shown."
            : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-[420px] overflow-auto hc-mini-scroll">
        <Table className="min-w-[620px]">
          <TableHeader className="[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-card">
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Transaction ID</TableHead>
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Date</TableHead>
              <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">Amount</TableHead>
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Cause</TableHead>
              <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Status</TableHead>
              <AdminTableActionHead width="w-[96px] min-w-[96px] max-w-[96px]" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <AdminTableSkeletonRows colSpan={6} height="h-14" />
            ) : rows.length === 0 ? (
              <AdminTableEmptyRow colSpan={6} title="No payments" description="No payments have been recorded yet." />
            ) : (
              rows.map((t, idx) => {
                const id = String(t?.id || t?.transactionId || "");
                const date = t?.createdAt || t?.at || t?.dueDate || null;
                const amount = Number(t?.amount || t?.installmentAmount || 0);
                const cur = String(t?.currency || currency || "USD");
                const cause = String(t?.causeLabel || t?.primaryCauseLabel || "");
                const rawStatus = String(t?.statusLabel || t?.status || "");
                const statusText = statusLabelFor(rawStatus);
                const busy = retryingId && String(retryingId) === id;
                const showRetry = canRetry && t?.canRetry;

                return (
                  <TableRow key={id || `${idx}-${date}`} className="group hover:bg-muted/50">
                    <TableCell className="h-14 px-3 py-0">
                      {id ? (
                        <Badge variant="outline" className="font-mono text-xs">
                          {shortId(id)}
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className="h-14 px-3 py-0 text-muted-foreground">{formatDate(date)}</TableCell>
                    <TableCell className="h-14 px-3 py-0 text-right font-semibold tabular-nums">
                      {formatCurrency(amount, cur)}
                    </TableCell>
                    <TableCell className="h-14 max-w-[220px] px-3 py-0 whitespace-normal">{cause || null}</TableCell>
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
