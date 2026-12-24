"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminDonorActivity } from "@/services/admin";
import AdminSelect from "@/app/admin/components/AdminSelect";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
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

function normalizePagination(p) {
  if (!p || typeof p !== "object") return null;
  const page = Number(p?.page ?? p?.currentPage ?? 1);
  const limit = Number(p?.limit ?? p?.pageSize ?? 20);
  const total = Number(p?.total ?? p?.totalItems ?? 0);
  const totalPages = Number(p?.totalPages ?? p?.pages ?? (Number.isFinite(limit) && limit > 0 ? Math.ceil(total / limit) : 1));
  return {
    ...p,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : 0,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
  };
}

function unwrapPagination(res) {
  const raw =
    res?.pagination ||
    res?.data?.pagination ||
    res?.data?.data?.pagination ||
    res?.meta?.pagination ||
    res?.data?.meta?.pagination ||
    null;
  return normalizePagination(raw);
}

const DonorActivityModal = ({ open, donorKey, onClose }) => {
  const key = useMemo(() => String(donorKey || "").trim(), [donorKey]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);
    setRows([]);
    setPagination(null);
    setPage(1);
    setLimit(20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!key) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorActivity(key, { page: String(page), limit: String(limit) });
        if (!alive) return;
        setRows(unwrapArray(res));
        setPagination(unwrapPagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load activity.");
        setRows([]);
        setPagination(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [open, key, page, limit]);

  const totalPages = Number(pagination?.totalPages || 1);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>All Activity</DialogTitle>
          <DialogDescription>{key || "—"}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <AdminSelect
            value={String(limit)}
            onChange={(next) => {
              setPage(1);
              setLimit(Number(next || 20));
            }}
            options={[
              { value: "10", label: "10 / page" },
              { value: "20", label: "20 / page" },
              { value: "50", label: "50 / page" },
            ]}
            className="h-8 w-[130px]"
          />
        </div>

        <div className="space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </>
          ) : rows.length === 0 ? (
            <Empty className="border-0 py-6">
              <EmptyDescription>No activity.</EmptyDescription>
            </Empty>
          ) : (
            rows.map((ev, idx) => {
              const desc = String(ev?.summary || ev?.description || "Activity");
              const ts = ev?.at || ev?.timestamp || null;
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 truncate text-sm font-semibold text-foreground">{desc}</div>
                      <div className="shrink-0 text-xs text-muted-foreground">{formatDateTime(ts)}</div>
                    </div>
                    {formName ? <div className="mt-1 text-xs text-muted-foreground">{formName}</div> : null}
                    {showAmount ? <div className="mt-1 text-xs font-semibold text-foreground">{formatCurrency(amt, currency)}</div> : null}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <AdminTablePagination
          className="px-0 pb-0"
          page={page}
          totalPages={totalPages}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
          onPageChange={setPage}
          disabled={loading}
          summary={
            <PaginationSummary
              page={page}
              limit={limit}
              total={Number(pagination?.total || 0)}
              label="activity entries"
            />
          }
        />
      </DialogContent>
    </Dialog>
  );
}

export default DonorActivityModal;
