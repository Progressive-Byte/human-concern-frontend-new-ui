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

const PREVIEW_LIMIT = 5;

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
  const total = Number(donations?.pagination?.total || rows.length);
  const preview = rows.slice(0, PREVIEW_LIMIT);
  const hasMore = total > PREVIEW_LIMIT || rows.length > PREVIEW_LIMIT;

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
        {hasMore ? (
          <p className="px-5 pt-2 text-xs text-muted-foreground">
            Showing latest {preview.length} of {total} payments
          </p>
        ) : null}

        <div className="w-full overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={tableHeadClass}>Date</TableHead>
                <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
                <TableHead className={tableHeadRightClass}>Amount</TableHead>
                <TableHead className={tableHeadClass}>Status</TableHead>
                <AdminTableActionHead width="w-[100px] min-w-[100px] max-w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <AdminTableSkeletonRows colSpan={5} height="h-12" />
              ) : preview.length === 0 ? (
                <AdminTableEmptyRow colSpan={5} title="No payments found" description="No payments recorded for this donor yet." />
              ) : (
                preview.map((r, idx) => {
                  const id = String(r?.id || idx);
                  const isOpen = expanded.has(id);
                  const lines = Array.isArray(r?.lineItems) ? r.lineItems : [];
                  const campaignForm = [r?.campaignName, r?.formName].filter(Boolean).join(" · ");
                  const payment = [r?.paymentMethod, r?.paymentMask].filter(Boolean).join(" ").trim();
                  const contextLabel = r?.receiptId || formatDate(r?.createdAt) || "payment";

                  return (
                    <Fragment key={id}>
                      <TableRow className="group hover:bg-muted/50">
                        <TableCell className="h-12 whitespace-nowrap px-4 py-0">{formatDate(r?.createdAt) || "—"}</TableCell>
                        <TableCell className="h-12 whitespace-normal px-4 py-0">{campaignForm || "—"}</TableCell>
                        <TableCell className="h-12 whitespace-nowrap px-4 py-0 text-right font-semibold tabular-nums">
                          {formatCurrency(r?.totalAmount ?? r?.amount, String(r?.currency || "USD"))}
                        </TableCell>
                        <TableCell className="h-12 whitespace-nowrap px-4 py-0">
                          <ReceiptStatusPill status={r?.transactionStatus || r?.status} />
                        </TableCell>
                        <AdminTableActionCell height="h-12" width="w-[100px] min-w-[100px] max-w-[100px]">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => toggle(id)}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? "Hide" : "Show"} details for ${contextLabel}`}
                            className="gap-1"
                          >
                            Details
                            <ChevronDown className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                          </Button>
                        </AdminTableActionCell>
                      </TableRow>

                      {isOpen ? (
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableCell colSpan={5} className="p-3">
                            <div className="space-y-4 rounded-lg bg-background px-4 py-3">
                              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
                                <div>
                                  <div className="text-xs text-muted-foreground">Type</div>
                                  <div className="mt-0.5 text-sm font-medium text-foreground">
                                    {r?.donationType === "recurring" ? "Recurring" : "One-time"}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-muted-foreground">Payment</div>
                                  <div className="mt-0.5 text-sm font-medium text-foreground">
                                    {payment || "Card on file"}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-muted-foreground">Receipt ID</div>
                                  <div className="mt-0.5 break-all font-mono text-xs text-foreground">
                                    {r?.receiptId || "—"}
                                  </div>
                                </div>
                              </div>

                              {lines.length > 0 ? (
                                <div>
                                  <div className="text-xs font-medium text-muted-foreground">Line items</div>
                                  <Table className="mt-2">
                                    <TableHeader>
                                      <TableRow className="text-left text-xs text-muted-foreground hover:bg-transparent">
                                        <TableHead className="py-1.5 pl-0 text-xs font-semibold text-muted-foreground">Fund code</TableHead>
                                        <TableHead className="py-1.5 text-xs font-semibold text-muted-foreground">Designation</TableHead>
                                        <TableHead className="py-1.5 text-xs font-semibold text-muted-foreground">Description</TableHead>
                                        <TableHead className="py-1.5 text-right text-xs font-semibold text-muted-foreground">Amount</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {lines.map((line, lineIdx) => (
                                        <TableRow key={`${id}-line-${lineIdx}`}>
                                          <TableCell className="py-1.5 pl-0">{line?.fundCode || "—"}</TableCell>
                                          <TableCell className="py-1.5">{line?.designationCode || "—"}</TableCell>
                                          <TableCell className="whitespace-normal py-1.5">{line?.label || "—"}</TableCell>
                                          <TableCell className="whitespace-nowrap py-1.5 text-right font-semibold tabular-nums">
                                            {formatCurrency(line?.amount, String(r?.currency || "USD"))}
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              ) : (
                                <p className="text-sm text-muted-foreground">No line items recorded for this payment.</p>
                              )}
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
