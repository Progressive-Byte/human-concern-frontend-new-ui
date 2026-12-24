"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminDonorDonations } from "@/services/admin";
import { AddOnList } from "@/components/common/AddOnList";
import AdminSelect from "@/app/admin/components/AdminSelect";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
import StatusBadge from "@/app/admin/components/StatusBadge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

function unwrapSummary(res) {
  return res?.summary || res?.data?.summary || res?.data?.data?.summary || null;
}

function transactionTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "succeeded" || s === "completed") return "success";
  if (s === "pending") return "warning";
  if (s === "processing") return "info";
  if (s === "failed") return "danger";
  if (s === "refunded") return "info";
  return "muted";
}

const DonorTransactionsModal = ({ open, donorKey, onClose }) => {
  const key = useMemo(() => String(donorKey || "").trim(), [donorKey]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState("");

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);
    setRows([]);
    setPagination(null);
    setSummary(null);
    setPage(1);
    setLimit(20);
    setStatus("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!key) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorDonations(key, {
          page: String(page),
          limit: String(limit),
          sort: "createdAt",
          order: "desc",
          status: status || undefined,
        });
        if (!alive) return;
        setRows(unwrapArray(res));
        setPagination(unwrapPagination(res));
        setSummary(unwrapSummary(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load transactions.");
        setRows([]);
        setPagination(null);
        setSummary(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [open, key, page, limit, status]);

  const totalPages = Number(pagination?.totalPages || 1);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>Payment History</DialogTitle>
          <DialogDescription>{key || "—"}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <AdminSelect
              value={status}
              onChange={(next) => {
                setPage(1);
                setStatus(next);
              }}
              options={[
                { value: "", label: "All Status" },
                { value: "pending", label: "Pending" },
                { value: "succeeded", label: "Succeeded" },
                { value: "failed", label: "Failed" },
                { value: "refunded", label: "Refunded" },
              ]}
              className="h-8 w-[150px]"
            />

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

          {summary ? (
            <div className="text-sm text-muted-foreground">
              Total: <span className="font-medium text-foreground">{formatCurrency(Number(summary?.totalAmount || 0))}</span>
            </div>
          ) : null}
        </div>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No transactions.</EmptyDescription>
          </Empty>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Cause</TableHead>
                  <TableHead className={tableHeadClass}>Add-ons</TableHead>
                  <TableHead className={tableHeadClass}>Amount</TableHead>
                  <TableHead className={tableHeadClass}>Status</TableHead>
                  <TableHead className={`${tableHeadClass} text-right`}>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((d) => {
                  const id = String(d?.id || "");
                  const causes = Array.isArray(d?.causes) ? d.causes : [];
                  const causeName =
                    typeof d?.cause?.name === "string" && d.cause.name.trim()
                      ? d.cause.name.trim()
                      : causes.length === 1 && typeof causes[0]?.name === "string"
                        ? causes[0].name
                        : causes.length > 1 && typeof causes[0]?.name === "string"
                          ? `${causes[0].name} +${causes.length - 1}`
                          : "—";
                  const amount = Number(d?.amount || 0);
                  const st = String(d?.status || "—");
                  const createdAt = d?.createdAt || null;
                  return (
                    <TableRow key={id || `${causeName}-${createdAt}`} className="hover:bg-muted/50">
                      <TableCell className="px-4 py-3">{causeName}</TableCell>
                      <TableCell className="py-3">
                        <AddOnList addons={d?.addons} currency={String(d?.currency || "USD")} max={3} />
                        {!(Array.isArray(d?.addons) && d.addons.length) ? <span className="text-muted-foreground">—</span> : null}
                      </TableCell>
                      <TableCell className="py-3 font-semibold">{formatCurrency(amount)}</TableCell>
                      <TableCell className="py-3">
                        <StatusBadge tone={transactionTone(st)}>{st}</StatusBadge>
                      </TableCell>
                      <TableCell className="pr-4 py-3 text-right text-muted-foreground">{formatDateTime(createdAt)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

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
              label="transactions"
            />
          }
        />
      </DialogContent>
    </Dialog>
  );
}
export default DonorTransactionsModal;
