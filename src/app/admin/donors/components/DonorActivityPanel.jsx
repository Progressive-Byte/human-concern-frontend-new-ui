"use client";

import { useEffect, useState } from "react";
import { getAdminDonorActivity } from "@/services/admin";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function readParam(name, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = new URLSearchParams(window.location.search).get(name);
  return value === null || value === "" ? fallback : value;
}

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

const DonorActivityPanel = ({ donorKey, onParamsChange }) => {
  const [page, setPage] = useState(() => Math.max(1, Number(readParam("activityPage", "1")) || 1));
  const [limit, setLimit] = useState(() => Math.max(1, Number(readParam("activityLimit", "20")) || 20));
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    onParamsChange?.({
      activityPage: page > 1 ? page : null,
      activityLimit: limit !== 20 ? limit : null,
    });
  }, [page, limit, onParamsChange]);

  useEffect(() => {
    let alive = true;
    if (!donorKey) return undefined;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorActivity(donorKey, { page: String(page), limit: String(limit) });
        if (!alive) return;
        setRows(unwrapArray(res));
        setPagination(unwrapPagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load activity.");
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
  }, [donorKey, page, limit, retryKey]);

  const currentPage = Number(pagination?.page || page);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-2">
        <CardTitle className="text-base">Activity</CardTitle>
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

      {loading ? (
        <div className="space-y-3 px-5 pb-5">
          <Skeleton className="h-16 rounded-lg" />
          <Skeleton className="h-16 rounded-lg" />
          <Skeleton className="h-16 rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No activity yet.</EmptyDescription>
        </Empty>
      ) : (
        <div className="space-y-4 px-5 pt-1 pb-5">
          {rows.map((ev, idx) => {
            const desc = String(ev?.summary || ev?.description || ev?.message || "Activity");
            const ts = ev?.at || ev?.timestamp || ev?.createdAt || ev?.time || null;
            const meta = ev?.meta && typeof ev.meta === "object" ? ev.meta : null;
            const formName = typeof meta?.formName === "string" ? meta.formName : "";
            const amt = meta?.amount ?? ev?.amount;
            const currency = String(meta?.currency || ev?.currency || "USD");
            const showAmount = typeof amt === "number" && Number.isFinite(amt);
            return (
              <div key={`${idx}-${desc}`} className="flex items-start gap-3">
                <div className="mt-3 flex size-3 shrink-0 items-center justify-center">
                  <span className="size-2.5 rounded-full bg-foreground" />
                </div>
                <div className="min-w-0 flex-1 rounded-lg bg-muted/50 px-4 py-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
                    <div className="min-w-0 break-words text-sm font-semibold text-foreground">{desc}</div>
                    <div className="shrink-0 text-xs text-muted-foreground">{formatDateTime(ts)}</div>
                  </div>
                  {formName ? <div className="mt-1 text-xs text-muted-foreground">{formName}</div> : null}
                  {showAmount ? (
                    <div className="mt-1 text-xs font-semibold text-foreground">{formatCurrency(amt, currency)}</div>
                  ) : null}
                </div>
              </div>
            );
          })}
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
            summary={<PaginationSummary page={currentPage} limit={limit} total={total} label="activity entries" />}
          />
        </div>
      ) : null}
    </Card>
  );
};

export default DonorActivityPanel;
