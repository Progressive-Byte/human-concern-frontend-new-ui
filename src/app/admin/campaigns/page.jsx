"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminCampaigns, getAdminCauses, getAdminDesignations } from "@/services/admin";
import CampaignsHeader from "./components/CampaignsHeader";
import CampaignsFilters from "./components/CampaignsFilters";
import CampaignsTable from "./components/CampaignsTable";
import CampaignUpsertModal from "./components/CampaignUpsertModal";
import FundraisingTabs from "@/app/admin/components/FundraisingTabs";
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

const DEFAULT_FILTERS = {
  page: "1",
  limit: "15",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
  designationId: "",
  causeId: "",
  zakat: "",
  formKind: "",
  goal: "",
  createdFrom: "",
  createdTo: "",
};

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

// The chosen day, in the admin's own time zone, so it matches the "Created On" column.
function dayToIso(day, time) {
  const date = new Date(`${day}T${time}`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function toOptions(result) {
  const items = result.status === "fulfilled" ? result.value?.data?.items : null;
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ value: String(item.id || item._id), label: item.name || "—" }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

const AdminCampaignsPage = () => {
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [designationOptions, setDesignationOptions] = useState([]);
  const [causeOptions, setCauseOptions] = useState([]);

  const [upsertOpen, setUpsertOpen] = useState(false);
  const [upsertMode, setUpsertMode] = useState("create");
  const [upsertCampaignId, setUpsertCampaignId] = useState("");

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  function openCreate() {
    setUpsertMode("create");
    setUpsertCampaignId("");
    setUpsertOpen(true);
  }

  function openEdit(campaignId) {
    setUpsertMode("edit");
    setUpsertCampaignId(String(campaignId || ""));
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

  // A list that fails to load (for example, no permission to read it) only hides its own filter.
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      getAdminDesignations({ page: "1", limit: "200" }),
      getAdminCauses({ page: "1", limit: "200" }),
    ]).then(([designations, causes]) => {
      if (!alive) return;
      setDesignationOptions(toOptions(designations));
      setCauseOptions(toOptions(causes));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminCampaigns({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          designationId: filters.designationId,
          causeId: filters.causeId,
          zakat: filters.zakat,
          formKind: filters.formKind,
          goal: filters.goal,
          createdFrom: dayToIso(filters.createdFrom, "00:00:00"),
          createdTo: dayToIso(filters.createdTo, "23:59:59.999"),
        });
        if (!alive) return;
        setItems(res?.data?.items || []);
        setMeta(res?.meta || null);
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load campaigns.");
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
  }, [
    filters.page,
    filters.limit,
    filters.sort,
    filters.order,
    filters.status,
    filters.designationId,
    filters.causeId,
    filters.zakat,
    filters.formKind,
    filters.goal,
    filters.createdFrom,
    filters.createdTo,
    debouncedQ,
    refreshKey,
    urlReady,
  ]);

  const currency = useMemo(() => items?.find((i) => i?.currency)?.currency || "USD", [items]);
  const pagination = meta?.pagination || null;
  const hasActiveFilters = URL_FILTER_KEYS.some(
    (key) => !["page", "limit"].includes(key) && filters[key] !== DEFAULT_FILTERS[key]
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  function setPage(next) {
    setFilters((prev) => ({ ...prev, page: String(next) }));
  }

  return (
    <main className="min-w-0 p-4 md:p-6 space-y-4 md:space-y-6">
      <CampaignsHeader onCreate={openCreate} />

      <FundraisingTabs />

      {error && (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <CampaignsFilters
        q={filters.q}
        status={filters.status}
        hasActiveFilters={hasActiveFilters}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        filters={filters}
        designationOptions={designationOptions}
        causeOptions={causeOptions}
        onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
        sort={filters.sort}
        order={filters.order}
        onSortChange={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onClearFilters={clearFilters}
      />

      <CampaignsTable
        items={items}
        currency={currency}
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
        onPrevPage={() => setPage(Math.max(1, Number(pagination?.page || 1) - 1))}
        onNextPage={() => setPage(Number(pagination?.page || 1) + 1)}
        onPageChange={setPage}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
        onEdit={openEdit}
        onRefresh={refresh}
      />

      <CampaignUpsertModal
        open={upsertOpen}
        mode={upsertMode}
        campaignId={upsertCampaignId}
        onClose={() => setUpsertOpen(false)}
        onSuccess={() => refresh()}
      />
    </main>
  );
}
export default AdminCampaignsPage;