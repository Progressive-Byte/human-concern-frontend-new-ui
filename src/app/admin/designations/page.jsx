"use client";

import { useEffect, useState } from "react";
import { archiveAdminDesignation, getAdminDesignations, restoreAdminDesignation, updateAdminDesignation } from "@/services/admin";
import DesignationsHeader from "./components/DesignationsHeader";
import DesignationsFilters from "./components/DesignationsFilters";
import DesignationsTable from "./components/DesignationsTable";
import DesignationUpsertModal from "./components/DesignationUpsertModal";
import FundraisingTabs from "@/app/admin/components/FundraisingTabs";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Button } from "@/components/ui/button";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

function normalizeItemsResponse(res) {
  return res?.data?.items || res?.data?.data?.items || res?.items || [];
}

function normalizeMeta(res) {
  return res?.meta || res?.data?.meta || res?.data?.data?.meta || null;
}

function normalizeDesignation(raw) {
  const id = String(raw?._id || raw?.id || "");
  const code = String(raw?.code ?? "");
  const name = String(raw?.name || "");
  const status = String(raw?.status || "");
  const enabled = Boolean(raw?.enabled ?? true);
  const createdAt = String(raw?.createdAt || "");

  return { id, code, name, status, enabled, createdAt };
}

const DEFAULT_FILTERS = {
  page: "1",
  limit: "15",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
};

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

const AdminDesignationsPage = () => {
  const toast = useToast();

  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [upsertOpen, setUpsertOpen] = useState(false);
  const [upsertMode, setUpsertMode] = useState("create");
  const [upsertDesignation, setUpsertDesignation] = useState(null);

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  function openCreate() {
    setUpsertMode("create");
    setUpsertDesignation(null);
    setUpsertOpen(true);
  }

  function openEdit(designation) {
    setUpsertMode("edit");
    setUpsertDesignation(designation || null);
    setUpsertOpen(true);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const next = { ...DEFAULT_FILTERS };
    for (const key of URL_FILTER_KEYS) {
      if (!sp.has(key)) continue;
      const raw = sp.get(key);
      if (raw !== null) next[key] = raw;
    }
    setFilters(next);
    setUrlReady(true);
  }, []);

  useEffect(() => {
    if (!urlReady || typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const key of URL_FILTER_KEYS) {
      const value = String(filters[key] ?? "");
      const defaultValue = String(DEFAULT_FILTERS[key] ?? "");
      if (!value || value === defaultValue) sp.delete(key);
      else sp.set(key, value);
    }
    const query = sp.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    const current = `${window.location.pathname}${window.location.search}`;
    if (next !== current) window.history.replaceState(null, "", next);
  }, [filters, urlReady]);

  useEffect(() => {
    if (!urlReady) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDesignations({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
        });
        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeDesignation);
        setItems(normalized);
        setMeta(normalizeMeta(res));
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load designations.");
        setItems([]);
        setMeta(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [filters.page, filters.limit, filters.sort, filters.order, filters.status, debouncedQ, refreshKey, urlReady]);

  async function handleToggleEnabled(designationId, nextEnabled) {
    const prevItems = items;
    setItems((prev) => prev.map((d) => (d.id === designationId ? { ...d, enabled: nextEnabled } : d)));

    try {
      await updateAdminDesignation(designationId, { enabled: Boolean(nextEnabled) });
      toast.success(nextEnabled ? "Enabled" : "Disabled");
    } catch (e) {
      setItems(prevItems);
      toast.error(e?.message || "Failed to update.");
    }
  }

  async function handleArchive(designation) {
    const id = designation?.id;
    if (!id) return;

    try {
      await archiveAdminDesignation(id);
      toast.success("Archived");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Archive failed.");
    }
  }

  async function handleRestore(designation) {
    const id = designation?.id;
    if (!id) return;

    try {
      await restoreAdminDesignation(id);
      toast.success("Restored");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Restore failed.");
    }
  }

  const pagination = meta?.pagination || null;
  const currentPage = Number(pagination?.page || filters.page || 1);
  const limit = Number(pagination?.limit || filters.limit || 15);
  const total = Number(pagination?.total || 0);
  const totalPages = Number(pagination?.totalPages || Math.max(1, Math.ceil(total / Math.max(1, limit))));
  const hasActiveFilters = Boolean(
    filters.q ||
    filters.status ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.order !== DEFAULT_FILTERS.order
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  function setPage(next) {
    setFilters((prev) => ({ ...prev, page: String(next) }));
  }

  return (
    <main className="min-w-0 space-y-4 p-4 md:space-y-6 md:p-6">
      <DesignationsHeader onCreate={openCreate} />

      <FundraisingTabs />

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <DesignationsFilters
        q={filters.q}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        status={filters.status}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        hasActiveFilters={hasActiveFilters}
        sort={filters.sort}
        order={filters.order}
        onSortChange={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onClearFilters={clearFilters}
      />

      <DesignationsTable
        items={items}
        loading={loading}
        pagination={{ page: currentPage, totalPages, total, limit }}
        sort={filters.sort}
        order={filters.order}
        hasActiveFilters={hasActiveFilters}
        onSort={(field) =>
          setFilters((prev) => ({
            ...prev,
            page: "1",
            sort: field,
            order: prev.sort === field ? (prev.order === "asc" ? "desc" : "asc") : "desc",
          }))
        }
        onClearFilters={clearFilters}
        onCreate={openCreate}
        onPrevPage={() => setPage(Math.max(1, currentPage - 1))}
        onNextPage={() => setPage(Math.min(totalPages, currentPage + 1))}
        onPageChange={setPage}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
        onEdit={openEdit}
        onToggleEnabled={handleToggleEnabled}
        onArchive={handleArchive}
        onRestore={handleRestore}
      />

      <DesignationUpsertModal
        open={upsertOpen}
        mode={upsertMode}
        designation={upsertDesignation}
        onClose={() => setUpsertOpen(false)}
        onSuccess={() => refresh()}
      />
    </main>
  );
};

export default AdminDesignationsPage;
