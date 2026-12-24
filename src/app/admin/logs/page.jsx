"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminAuditLogs } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import LogsHeader from "./components/LogsHeader";
import LogsFilters from "./components/LogsFilters";
import LogsTable from "./components/LogsTable";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

function parseItems(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

function parsePagination(res) {
  const p = res?.meta?.pagination || res?.data?.meta?.pagination || res?.pagination || null;
  if (!p || typeof p !== "object") return null;
  const page = Number(p?.page ?? 1);
  const limit = Number(p?.limit ?? 20);
  const total = Number(p?.total ?? 0);
  const totalPages = Number.isFinite(limit) && limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;
  return {
    ...p,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : 0,
    totalPages,
  };
}

function toIsoFromDateInput(value, kind) {
  const s = String(value || "").trim();
  if (!s) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  if (kind === "to") return new Date(`${s}T23:59:59.999Z`).toISOString();
  return new Date(`${s}T00:00:00.000Z`).toISOString();
}

function emptyFilters() {
  return {
    page: "1",
    limit: "20",
    sort: "-createdAt",
    q: "",
    actionPrefix: "",
    actorEmail: "",
    fromDate: "",
    toDate: "",
  };
}

const AdminLogsPage = () => {
  const toast = useToast();

  const [filters, setFilters] = useState(emptyFilters);
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminAuditLogs({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          q: debouncedQ,
          actionPrefix: filters.actionPrefix,
          actorEmail: filters.actorEmail,
          from: toIsoFromDateInput(filters.fromDate, "from"),
          to: toIsoFromDateInput(filters.toDate, "to"),
        });
        if (!alive) return;
        setItems(parseItems(res));
        setPagination(parsePagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load logs.");
        setItems([]);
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
  }, [filters.page, filters.limit, filters.sort, filters.actionPrefix, filters.actorEmail, debouncedQ, filters.fromDate, filters.toDate]);

  const rows = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  function clearFilters() {
    setFilters(emptyFilters());
    toast.success("Filters cleared");
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <LogsHeader />

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <LogsFilters
        q={filters.q}
        actionPrefix={filters.actionPrefix}
        actorEmail={filters.actorEmail}
        fromDate={filters.fromDate}
        toDate={filters.toDate}
        sort={filters.sort}
        limit={filters.limit}
        onChangeQ={(next) => setFilters((p) => ({ ...p, page: "1", q: next }))}
        onChangeActionPrefix={(next) => setFilters((p) => ({ ...p, page: "1", actionPrefix: next }))}
        onChangeActorEmail={(next) => setFilters((p) => ({ ...p, page: "1", actorEmail: next }))}
        onChangeFromDate={(next) => setFilters((p) => ({ ...p, page: "1", fromDate: next }))}
        onChangeToDate={(next) => setFilters((p) => ({ ...p, page: "1", toDate: next }))}
        onChangeSort={(next) => setFilters((p) => ({ ...p, page: "1", sort: next }))}
        onChangeLimit={(next) => setFilters((p) => ({ ...p, page: "1", limit: next }))}
        onClear={clearFilters}
      />

      <LogsTable
        rows={rows}
        loading={loading}
        pagination={pagination}
        onPrev={() => setFilters((p) => ({ ...p, page: String(Math.max(1, Number(pagination?.page || 1) - 1)) }))}
        onNext={() => setFilters((p) => ({ ...p, page: String(Number(pagination?.page || 1) + 1) }))}
        onPageChange={(next) => setFilters((p) => ({ ...p, page: String(next) }))}
      />
    </main>
  );
}

export default AdminLogsPage;
