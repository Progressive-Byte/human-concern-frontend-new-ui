"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { getAdminForms } from "@/services/admin";
import FormsFilters from "@/app/admin/forms/components/FormsFilters";
import FormsTable from "@/app/admin/forms/components/FormsTable";
import ComplexFormQuickStartModal from "@/app/admin/forms/components/ComplexFormQuickStartModal";
import SimpleFormQuickStartModal from "@/app/admin/forms/components/SimpleFormQuickStartModal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

function parseItems(res) {
  return res?.data?.items || res?.data?.data?.items || res?.items || [];
}

function parsePagination(res) {
  return res?.meta?.pagination || res?.meta?.data?.pagination || res?.pagination || null;
}

const DEFAULT_FILTERS = {
  page: "1",
  limit: "10",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
  formKind: "",
  designationId: "",
  causeId: "",
  zakat: "",
};

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

const CampaignFormsTab = ({ campaignId }) => {
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [simpleQuickStartOpen, setSimpleQuickStartOpen] = useState(false);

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
    if (!urlReady || !campaignId) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminForms({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          formKind: filters.formKind,
          designationId: filters.designationId,
          causeId: filters.causeId,
          zakat: filters.zakat,
          campaignId,
        });
        if (!alive) return;
        setItems(parseItems(res));
        setPagination(parsePagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load forms.");
        setItems([]);
        setPagination(null);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [
    campaignId,
    filters.page,
    filters.limit,
    filters.sort,
    filters.order,
    filters.status,
    filters.formKind,
    filters.designationId,
    filters.causeId,
    filters.zakat,
    debouncedQ,
    refreshKey,
    urlReady,
  ]);

  function setPage(next) {
    setFilters((prev) => ({ ...prev, page: String(next) }));
  }

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.status ||
    filters.formKind ||
    filters.designationId ||
    filters.causeId ||
    filters.zakat ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.order !== DEFAULT_FILTERS.order
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  function openCreate(kind) {
    if (!campaignId) return;
    if (kind === "simple") {
      setSimpleQuickStartOpen(true);
      return;
    }
    setQuickStartOpen(true);
  }

  const newFormMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={!campaignId}
        className={buttonVariants({
          size: "sm",
          className: "h-8 w-full justify-center gap-1.5 px-3 text-xs sm:w-auto sm:text-[0.8rem]",
        })}
      >
        <Plus />
        New form
        <ChevronDown className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[260px]">
        <DropdownMenuItem onClick={() => openCreate("complex")} className="flex flex-col items-start gap-0.5">
          <span>Complex form</span>
          <span className="text-xs text-muted-foreground">Full form: objectives, add-ons, media</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => openCreate("simple")} className="flex flex-col items-start gap-0.5">
          <span>Simple form</span>
          <span className="text-xs text-muted-foreground">Amounts and purposes only</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <FormsFilters
            q={filters.q}
            status={filters.status}
            formKind={filters.formKind}
            designationId={filters.designationId}
            causeId={filters.causeId}
            zakat={filters.zakat}
            onChangeContentFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
            sort={filters.sort}
            order={filters.order}
            campaigns={[]}
            showCampaignFilter={false}
            showColumnPicker
            mobileTrailing={<div className="w-full">{newFormMenu}</div>}
            onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
            onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
            onChangeFormKind={(next) => setFilters((prev) => ({ ...prev, page: "1", formKind: next }))}
            onChangeSort={(next) => setFilters((prev) => ({ ...prev, page: "1", sort: next }))}
            onChangeOrder={(next) => setFilters((prev) => ({ ...prev, page: "1", order: next }))}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
          />
        </div>

        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          {newFormMenu}
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => setRefreshKey((key) => key + 1)}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <FormsTable
        items={items}
        loading={loading}
        pagination={pagination}
        campaignIdFilter={campaignId}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onCreate={() => openCreate("complex")}
        onRefresh={() => setRefreshKey((key) => key + 1)}
        onPrevPage={() => setPage(Math.max(1, Number(pagination?.page || 1) - 1))}
        onNextPage={() => setPage(Number(pagination?.page || 1) + 1)}
        onPageChange={setPage}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
      />

      <ComplexFormQuickStartModal
        open={quickStartOpen}
        campaignId={campaignId}
        onClose={() => setQuickStartOpen(false)}
      />

      <SimpleFormQuickStartModal
        open={simpleQuickStartOpen}
        campaignId={campaignId}
        onClose={() => setSimpleQuickStartOpen(false)}
      />
    </div>
  );
};

export default CampaignFormsTab;
