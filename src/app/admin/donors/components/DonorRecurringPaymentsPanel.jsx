"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAdminDonorSchedules } from "@/services/admin";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
import AdminSelect from "@/app/admin/components/AdminSelect";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { formatCurrency, formatDate } from "@/utils/helpers";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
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

function unwrapSummary(res) {
  return res?.summary || res?.data?.summary || res?.data?.data?.summary || null;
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

function scheduleTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "active") return "success";
  if (s === "paused") return "warning";
  if (s === "cancelled" || s === "canceled") return "danger";
  if (s === "completed") return "info";
  return "muted";
}

function statusLabel(status) {
  const s = String(status || "").toLowerCase();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";
}

const DonorRecurringPaymentsPanel = ({ donorKey, onParamsChange }) => {
  const router = useRouter();
  const [status, setStatus] = useState(() => readParam("recurringStatus", "all"));
  const [page, setPage] = useState(() => Math.max(1, Number(readParam("recurringPage", "1")) || 1));
  const [limit, setLimit] = useState(() => Math.max(1, Number(readParam("recurringLimit", "20")) || 20));
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    onParamsChange?.({
      recurringStatus: status === "all" ? null : status,
      recurringPage: page > 1 ? page : null,
      recurringLimit: limit !== 20 ? limit : null,
    });
  }, [status, page, limit, onParamsChange]);

  useEffect(() => {
    let alive = true;
    if (!donorKey) return undefined;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorSchedules(donorKey, {
          status,
          page: String(page),
          limit: String(limit),
        });
        if (!alive) return;
        setRows(unwrapArray(res));
        setSummary(unwrapSummary(res));
        setPagination(unwrapPagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load recurring payments.");
        setRows([]);
        setSummary(null);
        setPagination(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [donorKey, status, page, limit, retryKey]);

  const currentPage = Number(pagination?.page || page);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-2">
        <CardTitle className="text-base">Recurring Payments</CardTitle>
        <CardAction>
          <AdminSelect
            value={status}
            onChange={(next) => {
              setPage(1);
              setStatus(next || "all");
            }}
            options={STATUS_OPTIONS}
            ariaLabel="Recurring payment status"
            className="h-8 w-[140px]"
          />
        </CardAction>
      </CardHeader>

      {summary ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pb-3 text-xs text-muted-foreground">
          <span>Active: <span className="font-medium text-foreground">{summary.activeSchedules ?? 0}</span></span>
          <span>Paused: <span className="font-medium text-foreground">{summary.pausedSchedules ?? 0}</span></span>
          <span>Cancelled: <span className="font-medium text-foreground">{summary.cancelledSchedules ?? 0}</span></span>
          <span>Completed: <span className="font-medium text-foreground">{summary.completedSchedules ?? 0}</span></span>
        </div>
      ) : null}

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

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          <Skeleton className="h-11 rounded-lg" />
          <Skeleton className="h-11 rounded-lg" />
          <Skeleton className="h-11 rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>
            {status === "all" ? "No recurring payments found." : "No recurring payments match this filter."}
          </EmptyDescription>
          {status !== "all" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPage(1);
                setStatus("all");
              }}
            >
              Clear filter
            </Button>
          ) : null}
        </Empty>
      ) : (
        <div className="w-full overflow-x-auto overflow-y-hidden">
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={tableHeadClass}>Fund</TableHead>
                <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
                <TableHead className={tableHeadClass}>Base amount</TableHead>
                <TableHead className={tableHeadClass}>Frequency</TableHead>
                <TableHead className={tableHeadClass}>Status</TableHead>
                <TableHead className={tableHeadClass}>Payment</TableHead>
                <TableHead className={`${tableHeadClass} text-right`}>Next charge</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s, idx) => {
                const id = String(s?.scheduleId || s?.donationId || "");
                const fund =
                  [s?.fundLabel, s?.fundCode ? `Fund ${s.fundCode}` : "", s?.designationCode ? `Designation ${s.designationCode}` : ""]
                    .filter(Boolean)
                    .join(" · ") || "—";
                const campaignForm = [s?.campaignName, s?.formName].filter(Boolean).join(" · ") || "—";
                const payment = [s?.paymentMethod, s?.paymentMask].filter(Boolean).join(" ").trim() || "Card on file";
                const scheduleStatus = String(s?.scheduleStatus || s?.status || "");
                return (
                  <TableRow
                    key={id || idx}
                    onClick={() => {
                      if (id) router.push(`/admin/schedules/${encodeURIComponent(id)}`);
                    }}
                    className={id ? "cursor-pointer hover:bg-muted/50" : "hover:bg-muted/50"}
                  >
                    <TableCell className="px-4 py-3">{fund}</TableCell>
                    <TableCell className="py-3 text-muted-foreground">{campaignForm}</TableCell>
                    <TableCell className="py-3 font-semibold tabular-nums">
                      {formatCurrency(Number(s?.baseAmount || 0), String(s?.currency || "USD"))}
                    </TableCell>
                    <TableCell className="py-3 text-muted-foreground">{s?.frequencyLabel || "Custom"}</TableCell>
                    <TableCell className="py-3">
                      <StatusBadge tone={scheduleTone(scheduleStatus)}>{statusLabel(scheduleStatus)}</StatusBadge>
                    </TableCell>
                    <TableCell className="py-3 text-muted-foreground">{payment}</TableCell>
                    <TableCell className="pr-4 py-3 text-right text-muted-foreground">
                      <div>{s?.nextDueDate ? formatDate(s.nextDueDate) : "—"}</div>
                      {id ? (
                        <Link
                          href={`/admin/schedules/${encodeURIComponent(id)}`}
                          onClick={(event) => event.stopPropagation()}
                          aria-label={`View details for ${fund === "—" ? campaignForm : fund}`}
                          className="mt-1 inline-flex rounded-sm text-xs font-semibold text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          View details →
                        </Link>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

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
            summary={<PaginationSummary page={currentPage} limit={limit} total={total} label="recurring payments" />}
          />
        </div>
      ) : null}
    </Card>
  );
};

export default DonorRecurringPaymentsPanel;
