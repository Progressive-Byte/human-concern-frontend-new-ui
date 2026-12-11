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
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function shortId(id) {
  const v = String(id || "");
  if (!v) return "—";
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
  const rows = Array.isArray(paymentHistory?.items) ? paymentHistory.items : Array.isArray(paymentHistory) ? paymentHistory : [];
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
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">Payment History</h2>
        {openEnded ? (
          <p className="mt-1 text-sm text-muted-foreground">
            This is an open-ended recurring payment. It keeps charging every period until cancelled, so only
            completed payments and the next scheduled one are shown.
          </p>
        ) : null}
      </div>

      <Table className="min-w-[1000px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Transaction ID</TableHead>
            <TableHead className={tableHeadClass}>Date</TableHead>
            <TableHead className={tableHeadRightClass}>Amount</TableHead>
            <TableHead className={tableHeadClass}>Cause</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <AdminTableActionHead width="w-[110px] min-w-[110px] max-w-[110px]" />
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
              const cause = String(t?.causeLabel || t?.primaryCauseLabel || "—");
              const status = String(t?.statusLabel || t?.status || "—");
              const busy = retryingId && String(retryingId) === id;
              const showRetry = canRetry && t?.canRetry;

              return (
                <TableRow key={id || `${idx}-${date}`} className="group hover:bg-muted/50">
                  <TableCell className="h-14 px-4 py-0">
                    <Badge variant="outline" className="font-semibold">
                      {shortId(id)}
                    </Badge>
                  </TableCell>
                  <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDate(date)}</TableCell>
                  <TableCell className="h-14 px-4 py-0 text-right font-semibold">{formatCurrency(amount, cur)}</TableCell>
                  <TableCell className="h-14 px-4 py-0 whitespace-normal">{cause}</TableCell>
                  <TableCell className="h-14 px-4 py-0">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusBadge tone={statusTone(status)}>{status}</StatusBadge>
                      <RowChips row={t} />
                    </div>
                  </TableCell>
                  <AdminTableActionCell height="h-14" width="w-[110px] min-w-[110px] max-w-[110px]">
                    {showRetry ? (
                      <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirmRow(t)}>
                        {busy ? "Queuing..." : "Retry"}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </AdminTableActionCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={Boolean(confirmRow)}
        title="Retry this payment?"
        description="This queues an immediate charge attempt. A payment can only be retried once per minute."
        confirmText="Retry payment"
        loading={confirmLoading}
        onClose={() => setConfirmRow(null)}
        onConfirm={handleConfirm}
      />
    </div>
  );
};

export default SchedulePaymentHistoryTable;
