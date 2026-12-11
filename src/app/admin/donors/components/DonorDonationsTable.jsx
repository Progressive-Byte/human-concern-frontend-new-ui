"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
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

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-44 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorReceiptsTable = ({ donations, loading, onViewAll }) => {
  const [expanded, setExpanded] = useState(() => new Set());

  if (loading) return <SkeletonCard />;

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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Receipt History</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onViewAll} disabled={!onViewAll}>
            View All
          </Button>
        </CardAction>
      </CardHeader>
      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>No receipts found.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll px-5 py-4">
          <Table containerClassName="overflow-visible" className="min-w-[980px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-2">Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Campaign / Form</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Receipt ID</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, idx) => {
                const id = String(r?.id || idx);
                const isOpen = expanded.has(id);
                const lines = Array.isArray(r?.lineItems) ? r.lineItems : [];
                const campaignForm = [r?.campaignName, r?.formName].filter(Boolean).join(" · ");
                const payment = [r?.paymentMethod, r?.paymentMask].filter(Boolean).join(" ").trim();

                return (
                  <Fragment key={id}>
                    <TableRow>
                      <TableCell className="whitespace-nowrap px-2 py-3">{formatDate(r?.createdAt) || "—"}</TableCell>
                      <TableCell className="whitespace-nowrap py-3 font-semibold">
                        {formatCurrency(r?.totalAmount ?? r?.amount, String(r?.currency || "USD"))}
                      </TableCell>
                      <TableCell className="whitespace-nowrap py-3">
                        {r?.donationType === "recurring" ? "Recurring" : "One-time"}
                      </TableCell>
                      <TableCell className="whitespace-normal py-3">{campaignForm || "—"}</TableCell>
                      <TableCell className="whitespace-nowrap py-3">{payment || "Card on file"}</TableCell>
                      <TableCell className="whitespace-nowrap py-3">
                        <ReceiptStatusPill status={r?.transactionStatus || r?.status} />
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate py-3 text-xs text-muted-foreground">
                        {r?.receiptId || "—"}
                      </TableCell>
                      <TableCell className="py-3">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toggle(id)}
                          disabled={lines.length === 0}
                          aria-label={isOpen ? "Hide line items" : "Show line items"}
                          className="gap-1"
                        >
                          <ChevronDown className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                          {lines.length}
                        </Button>
                      </TableCell>
                    </TableRow>

                    {isOpen ? (
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableCell colSpan={8} className="p-3">
                          <div className="rounded-lg bg-background px-4 py-3">
                            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Line items</div>
                            <Table className="mt-2">
                              <TableHeader>
                                <TableRow className="text-left text-xs uppercase tracking-wide text-muted-foreground hover:bg-transparent">
                                  <TableHead className="py-1.5 pl-0">Cause code</TableHead>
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
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
};

export default DonorReceiptsTable;
