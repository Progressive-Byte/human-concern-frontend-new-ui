"use client";

import { Fragment, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { getAdminDonorDonations } from "@/services/admin";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import AdminSelect from "@/app/admin/components/AdminSelect";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/utils/helpers";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "succeeded", label: "Succeeded" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

function readParam(name, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = new URLSearchParams(window.location.search).get(name);
  return value === null || value === "" ? fallback : value;
}

function unwrapArray(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

function unwrapPagination(res) {
  const p = res?.meta?.pagination || res?.data?.meta?.pagination || res?.pagination || res?.data?.pagination;
  if (!p || typeof p !== "object") return null;
  const page = Number(p.page ?? 1);
  const limit = Number(p.limit ?? 20);
  const total = Number(p.total ?? 0);
  const totalPages = Number(p.totalPages ?? p.pages ?? Math.max(1, Math.ceil(total / Math.max(1, limit))));
  return { ...p, page, limit, total, totalPages };
}

function receiptTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "succeeded" || s === "completed") return "success";
  if (s === "pending" || s === "requires_action") return "warning";
  if (s === "processing" || s === "refunded") return "info";
  if (s === "failed") return "danger";
  return "muted";
}

function ReceiptStatusPill({ status }) {
  const s = String(status || "").toLowerCase();
  const label = s ? s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "—";
  return <StatusBadge tone={receiptTone(s)}>{label}</StatusBadge>;
}

function PaymentHistoryMobileCard({ r, id, isOpen, onToggle }) {
  const lines = Array.isArray(r?.lineItems) ? r.lineItems : [];
  const campaignForm = [r?.campaignName, r?.formName].filter(Boolean).join(" · ");
  const payment = [r?.paymentMethod, r?.paymentMask].filter(Boolean).join(" ").trim();
  const contextLabel = r?.receiptId || formatDate(r?.createdAt) || "payment";

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{formatDate(r?.createdAt) || "—"}</div>
          <div className="mt-0.5 break-words text-sm font-medium text-foreground">
            {campaignForm || "—"}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-base font-semibold tabular-nums text-foreground">
            {formatCurrency(r?.totalAmount ?? r?.amount, String(r?.currency || "USD"))}
          </div>
          <div className="mt-1 flex justify-end">
            <ReceiptStatusPill status={r?.transactionStatus || r?.status} />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 break-words text-xs text-muted-foreground">
          {payment || "Card on file"}
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onToggle(id)}
          aria-expanded={isOpen}
          aria-label={`${isOpen ? "Hide" : "Show"} details for ${contextLabel}`}
          className="h-8 shrink-0 gap-1"
        >
          Details
          <ChevronDown className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </Button>
      </div>

      {isOpen ? (
        <div className="space-y-3 rounded-lg bg-muted/40 p-3">
          <div className="grid grid-cols-1 gap-3">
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
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Line items</div>
              {lines.map((line, lineIdx) => (
                <div key={`${id}-line-${lineIdx}`} className="rounded-lg bg-background px-3 py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 break-words font-medium text-foreground">
                      {line?.label || "—"}
                    </div>
                    <div className="shrink-0 font-semibold tabular-nums text-foreground">
                      {formatCurrency(line?.amount, String(r?.currency || "USD"))}
                    </div>
                  </div>
                  {line?.fundCode || line?.designationCode ? (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground">
                      {line?.fundCode ? (
                        <span>Fund: <span className="text-foreground">{line.fundCode}</span></span>
                      ) : null}
                      {line?.designationCode ? (
                        <span>Designation: <span className="text-foreground">{line.designationCode}</span></span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No line items recorded for this payment.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

const DonorPaymentHistoryPanel = ({ donorKey, onParamsChange }) => {
  const [status, setStatus] = useState(() => readParam("paymentStatus", ""));
  const [page, setPage] = useState(() => Math.max(1, Number(readParam("paymentPage", "1")) || 1));
  const [limit, setLimit] = useState(() => Math.max(1, Number(readParam("paymentLimit", "20")) || 20));
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [expanded, setExpanded] = useState(() => new Set());

  useEffect(() => {
    onParamsChange?.({
      paymentStatus: status || null,
      paymentPage: page > 1 ? page : null,
      paymentLimit: limit !== 20 ? limit : null,
    });
  }, [status, page, limit, onParamsChange]);

  useEffect(() => {
    let alive = true;
    if (!donorKey) return undefined;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorDonations(donorKey, {
          page: String(page),
          limit: String(limit),
          sort: "createdAt",
          order: "desc",
          status: status || undefined,
        });
        if (!alive) return;
        setRows(unwrapArray(res));
        setPagination(unwrapPagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load payment history.");
        setRows([]);
        setPagination(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [donorKey, page, limit, status, retryKey]);

  function toggle(id) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const currentPage = Number(pagination?.page || page);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="flex flex-col gap-2 px-5 pt-4 pb-2 sm:flex-row sm:items-start sm:justify-between">
        <CardTitle className="text-base">Payment History</CardTitle>
        <div className="w-full sm:w-auto">
          <AdminSelect
            value={status}
            onChange={(next) => {
              setPage(1);
              setStatus(next || "");
            }}
            options={STATUS_OPTIONS}
            ariaLabel="Payment status"
            className="h-8 w-full sm:w-[145px]"
          />
        </div>
      </CardHeader>

      {error ? (
        <div className="px-5 pb-4">
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setRetryKey((v) => v + 1)}>
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      ) : null}

      <CardContent className="p-0">
        <div className="space-y-3 p-3 sm:hidden">
          {loading ? (
            <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
              {[0, 1, 2].map((row) => (
                <div key={row} className="space-y-3 p-4">
                  <Skeleton className="h-5 w-2/3 rounded-md" />
                  <Skeleton className="h-4 w-1/2 rounded-md" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
              ))}
            </div>
          ) : rows.length === 0 ? (
            <Empty className="border border-dashed bg-card px-5 py-10">
              <EmptyHeader>
                <EmptyTitle>
                  {status ? "No payments match this filter" : "No payments found"}
                </EmptyTitle>
                <EmptyDescription>
                  {status
                    ? "Try another status or clear the filter."
                    : "No payments recorded for this donor yet."}
                </EmptyDescription>
              </EmptyHeader>
              {status ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => {
                    setPage(1);
                    setStatus("");
                  }}
                >
                  Clear filter
                </Button>
              ) : null}
            </Empty>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
              {rows.map((r, idx) => {
                const id = String(r?.id || idx);
                return (
                  <PaymentHistoryMobileCard
                    key={id}
                    r={r}
                    id={id}
                    isOpen={expanded.has(id)}
                    onToggle={toggle}
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden w-full overflow-x-auto overflow-y-hidden sm:block">
          <Table containerClassName="hc-table-scroll-under-lg" className="min-w-[720px]">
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
              ) : rows.length === 0 ? (
                <AdminTableEmptyRow
                  colSpan={5}
                  title={status ? "No payments match this filter" : "No payments found"}
                  description={
                    status
                      ? "Try another status or clear the filter."
                      : "No payments recorded for this donor yet."
                  }
                  action={
                    status ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPage(1);
                          setStatus("");
                        }}
                      >
                        Clear filter
                      </Button>
                    ) : null
                  }
                />
              ) : (
                rows.map((r, idx) => {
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

      {total > 0 ? (
        <div className="px-5 pt-4 pb-4">
          <AdminTablePagination
            page={currentPage}
            totalPages={totalPages}
            onPrev={() => setPage(Math.max(1, currentPage - 1))}
            onNext={() => setPage(Math.min(totalPages, currentPage + 1))}
            onPageChange={(next) => setPage(next)}
            onPageSizeChange={(next) => {
              setPage(1);
              setLimit(Number(next || 20));
            }}
            pageSize={limit}
            disabled={loading}
            summary={<PaginationSummary page={currentPage} limit={limit} total={total} label="payments" />}
          />
        </div>
      ) : null}
    </Card>
  );
};

export default DonorPaymentHistoryPanel;
