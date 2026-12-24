"use client";

import { useEffect, useState } from "react";
import { archiveAdminAddOn, disableAdminAddOn, enableAdminAddOn, getAdminAddOns, restoreAdminAddOn } from "@/services/admin";
import AddOnsHeader from "./components/AddOnsHeader";
import AddOnsFilters from "./components/AddOnsFilters";
import AddOnsTable from "./components/AddOnsTable";
import AddOnUpsertModal from "./components/AddOnUpsertModal";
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

function normalizePagination(res) {
  const p = res?.meta?.pagination || res?.data?.meta?.pagination || res?.data?.data?.meta?.pagination || null;
  if (!p) return null;

  const page = Number(p.page || 1);
  const limit = Number(p.limit || 15);
  const total = Number(p.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));

  return { page, limit, total, totalPages };
}

function normalizeAddOn(raw) {
  const id = String(raw?.id || raw?._id || "");
  const iconEmoji = String(raw?.iconEmoji || raw?.icon || raw?.emoji || "");
  const addonName = String(raw?.addonName || raw?.name || "");
  const shortDescription = String(raw?.shortDescription || raw?.description || "");
  const amountFieldLabel = String(raw?.amountFieldLabel || "");
  const amount = typeof raw?.amount === "number" ? raw.amount : Number(raw?.amount || 0);
  const labelUnderAmount = String(raw?.labelUnderAmount || "");
  const enabled = Boolean(raw?.enabled ?? false);
  const status = String(raw?.status || "");
  const createdAt = String(raw?.createdAt || "");
  const pricing = raw?.pricing || null;

  return { id, iconEmoji, addonName, shortDescription, amountFieldLabel, amount, labelUnderAmount, enabled, status, createdAt, pricing };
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

const AdminAddOnsPage = () => {
  const toast = useToast();

  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [upsertOpen, setUpsertOpen] = useState(false);
  const [upsertMode, setUpsertMode] = useState("create");
  const [upsertAddOn, setUpsertAddOn] = useState(null);

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  function openCreate() {
    setUpsertMode("create");
    setUpsertAddOn(null);
    setUpsertOpen(true);
  }

  function openEdit(addOn) {
    setUpsertMode("edit");
    setUpsertAddOn(addOn || null);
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
        const res = await getAdminAddOns({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
        });
        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeAddOn);
        setItems(normalized);
        setPagination(normalizePagination(res));
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load add-ons.");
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
  }, [
    filters.page,
    filters.limit,
    filters.sort,
    filters.order,
    filters.status,
    debouncedQ,
    refreshKey,
    urlReady,
  ]);

  async function handleToggleEnabled(addOnId, nextEnabled) {
    const prevItems = items;
    setItems((prev) => prev.map((a) => (a.id === addOnId ? { ...a, enabled: nextEnabled } : a)));

    try {
      if (Boolean(nextEnabled)) await enableAdminAddOn(addOnId);
      else await disableAdminAddOn(addOnId);
      toast.success(nextEnabled ? "Enabled" : "Disabled");
    } catch (e) {
      setItems(prevItems);
      toast.error(e?.message || "Failed to update.");
    }
  }

  async function handleArchive(addOn) {
    const id = addOn?.id;
    if (!id) return;

    try {
      await archiveAdminAddOn(id);
      toast.success("Archived");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Archive failed.");
    }
  }

  async function handleRestore(addOn) {
    const id = addOn?.id;
    if (!id) return;

    try {
      await restoreAdminAddOn(id);
      toast.success("Restored");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Restore failed.");
    }
  }

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const hasActiveFilters = Boolean(
    filters.q ||
    filters.status ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.order !== DEFAULT_FILTERS.order
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  return (
    <main className="min-w-0 space-y-4 p-4 md:space-y-6 md:p-6">
      <AddOnsHeader onCreate={openCreate} />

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

      <AddOnsFilters
        q={filters.q}
        status={filters.status}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        hasActiveFilters={hasActiveFilters}
        sort={filters.sort}
        order={filters.order}
        onSortChange={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onClearFilters={clearFilters}
      />

      <AddOnsTable
        items={items}
        loading={loading}
        pagination={pagination}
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
        onPrevPage={() => setFilters((prev) => ({ ...prev, page: String(Math.max(1, currentPage - 1)) }))}
        onNextPage={() => setFilters((prev) => ({ ...prev, page: String(Math.min(totalPages, currentPage + 1)) }))}
        onPageChange={(next) => setFilters((prev) => ({ ...prev, page: String(next) }))}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
        onEdit={openEdit}
        onToggleEnabled={handleToggleEnabled}
        onArchive={handleArchive}
        onRestore={handleRestore}
      />

      <AddOnUpsertModal
        open={upsertOpen}
        mode={upsertMode}
        addOn={upsertAddOn}
        onClose={() => setUpsertOpen(false)}
        onSuccess={() => refresh()}
      />
    </main>
  );
}
export default AdminAddOnsPage;