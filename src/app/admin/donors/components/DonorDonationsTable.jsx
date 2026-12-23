"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { formatCurrency, formatDate } from "@/utils/helpers";

function receiptTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "succeeded" || s === "completed") return "success";
  if (s === "pending" || s === "requires_action") return "warning";
  if (s === "processing") return "info";
  if (s === "refunded") return "info";
  if (s === "failed") return "danger";
  return "muted";
}

function ReceiptStatusPill({ status }) {
  const s = String(status || "").toLowerCase();
  const label = s ? s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "—";
  return <StatusBadge tone={receiptTone(s)}>{label}</StatusBadge>;
}

const DonorReceiptsTable = ({ donations, loading, onViewAll }) => {
  const [expanded, setExpanded] = useState(() => new Set());
  const rows = Array.isArray(donations?.data) ? donations.data : [];

  const toggle = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">Payment History</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onViewAll} disabled={!onViewAll}>
            View All
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="p-0">
      <div className="w-full overflow-x-auto">
      <Table className="min-w-[860px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Date</TableHead>
            <TableHead className={tableHeadRightClass}>Amount</TableHead>
            <TableHead className={tableHeadClass}>Type</TableHead>
            <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
            <TableHead className={tableHeadClass}>Payment</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <TableHead className={tableHeadClass}>Receipt ID</TableHead>
            <AdminTableActionHead width="w-[70px] min-w-[70px] max-w-[70px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={8} height="h-12" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow colSpan={8} title="No payments found" description="No payments recorded for this donor yet." />
          ) : (
            rows.map((r, idx) => {
              const id = String(r?.id || idx);
              const isOpen = expanded.has(id);
              const lines = Array.isArray(r?.lineItems) ? r.lineItems : [];
              const campaignForm = [r?.campaignName, r?.formName].filter(Boolean).join(" · ");
              const payment = [r?.paymentMethod, r?.paymentMask].filter(Boolean).join(" ").trim();

              return (
                <Fragment key={id}>
                  <TableRow className="group hover:bg-muted/50">
                    <TableCell className="h-12 whitespace-nowrap px-4 py-0">{formatDate(r?.createdAt) || "—"}</TableCell>
                    <TableCell className="h-12 whitespace-nowrap px-4 py-0 text-right font-semibold tabular-nums">
                      {formatCurrency(r?.totalAmount ?? r?.amount, String(r?.currency || "USD"))}
                    </TableCell>
                    <TableCell className="h-12 whitespace-nowrap px-4 py-0">
                      {r?.donationType === "recurring" ? "Recurring" : "One-time"}
                    </TableCell>
                    <TableCell className="h-12 whitespace-normal px-4 py-0">{campaignForm || "—"}</TableCell>
                    <TableCell className="h-12 whitespace-nowrap px-4 py-0">{payment || "Card on file"}</TableCell>
                    <TableCell className="h-12 whitespace-nowrap px-4 py-0">
                      <ReceiptStatusPill status={r?.transactionStatus || r?.status} />
                    </TableCell>
                    <TableCell className="h-12 max-w-[160px] truncate px-4 py-0 text-xs text-muted-foreground">
                      {r?.receiptId || "—"}
                    </TableCell>
                    <AdminTableActionCell height="h-12" width="w-[70px] min-w-[70px] max-w-[70px]">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggle(id)}
                        disabled={lines.length === 0}
                        aria-label={`${isOpen ? "Hide" : "Show"} line items for ${r?.receiptId || formatDate(r?.createdAt) || "payment"}`}
                        className="gap-1"
                      >
                        <ChevronDown className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                        {lines.length}
                      </Button>
                    </AdminTableActionCell>
                  </TableRow>

                  {isOpen ? (
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableCell colSpan={8} className="p-3">
                        <div className="rounded-lg bg-background px-4 py-3">
                          <div className="text-xs font-medium text-muted-foreground">Line items</div>
                          <Table className="mt-2">
                            <TableHeader>
                              <TableRow className="text-left text-xs text-muted-foreground hover:bg-transparent">
                                <TableHead className="py-1.5 pl-0 text-xs font-semibold text-muted-foreground">Fund code</TableHead>
                                <TableHead className="py-1.5">Designation</TableHead>
                                <TableHead className="py-1.5">Description</TableHead>
                                <TableHead className="py-1.5">Amount</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {lines.map((line, lineIdx) => (
                                <TableRow key={`${id}-line-${lineIdx}`}>
                                  <TableCell className="py-1.5 pl-0">{line?.fundCode || "—"}</TableCell>
                                  <TableCell className="py-1.5">{line?.designationCode || "—"}</TableCell>
                                  <TableCell className="whitespace-normal py-1.5">{line?.label || "—"}</TableCell>
                                  <TableCell className="whitespace-nowrap py-1.5 font-semibold">
                                    {formatCurrency(line?.amount, String(r?.currency || "USD"))}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
      </div>
      </CardContent>
    </Card>
  );
};

export default DonorReceiptsTable;
