"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminSchedules } from "@/services/admin";
import { useCampaignFormOptions } from "@/app/admin/components/useCampaignFormOptions";
import SchedulesHeader from "./components/SchedulesHeader";
import SchedulesFilters from "./components/SchedulesFilters";
import SchedulesTable from "./components/SchedulesTable";

const DEFAULT_FILTERS = {
  page: "1",
  limit: "20",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
  campaignId: "",
  formId: "",
  causeId: "",
  designationId: "",
  frequency: "",
  nextDue: "",
  // Sent to the API as `currency` and `source`. Other Finance tabs already use those two names in
  // the shared page link.
  currencies: "",
  site: "",
};

const EXTRA_FILTER_KEYS = ["campaignId", "formId", "causeId", "designationId", "frequency", "nextDue", "currencies", "site"];
const STATUSES = ["active", "completed", "cancelled"];

// The Finance tabs share one page link. Another tab can leave a status this list does not have, or
// several campaigns or forms where this list takes one.
function canUseFromLink(key, value) {
  if (key === "status") return STATUSES.includes(value);
  if (key === "campaignId" || key === "formId") return !value.includes(",");
  return true;
}

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

function normalizeItemsResponse(res) {
  const r = res || {};
  if (Array.isArray(r?.data?.items)) return r.data.items;
  if (Array.isArray(r?.data?.data?.items)) return r.data.data.items;
  if (Array.isArray(r?.items)) return r.items;
  if (Array.isArray(r?.data)) return r.data;
  return [];
}

function normalizePagination(res) {
  const p =
    res?.meta?.pagination ||
    res?.data?.meta?.pagination ||
    res?.pagination ||
    res?.data?.pagination ||
    res?.data?.data?.pagination ||
    null;
  if (!p) return null;

  const page = Number(p?.page ?? 1);
  const limit = Number(p?.limit ?? 20);
  const total = Number(p?.total ?? 0);
  const totalPages = Number(p?.totalPages ?? (Number.isFinite(limit) && limit > 0 ? Math.ceil(total / limit) : 1));

  return {
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : 0,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
    hasPrev: p?.hasPrev ?? undefined,
    hasNext: p?.hasNext ?? undefined,
  };
}

function normalizeScheduleRow(raw) {
  const donationId = String(raw?.donationId || raw?.scheduleId || "");
  const formName = String(raw?.formName || "");
  const donorDisplay = raw?.donorDisplay && typeof raw.donorDisplay === "object" ? raw.donorDisplay : null;
  const donorLabel = String(donorDisplay?.label || "");
  const donorEmail = donorDisplay?.email ? String(donorDisplay.email) : "";
  const frequencyLabel = String(raw?.frequencyLabel || "");
  const primaryCauseLabel = String(raw?.primaryCauseLabel || "");
  const scheduleStatus = String(raw?.scheduleStatus || "").toLowerCase();
  const nextDueDate = raw?.nextDueDate || null;
  const installmentAmount = typeof raw?.installmentAmount === "number" ? raw.installmentAmount : Number(raw?.installmentAmount || 0);
  const currency = String(raw?.currency || "USD");
  const causeType = raw?.causeType ? String(raw.causeType) : "";
  const totalDonationAmount = typeof raw?.totalDonationAmount === "number" ? Number(raw?.totalDonationAmount || 0) : 0;
  const nextDonationAmount = typeof raw?.nextDonationAmount === "number" ? Number(raw?.nextDonationAmount || 0) : 0;

  return {
    donationId,
    formName,
    source: String(raw?.source || ""),
    donor: { label: donorLabel, email: donorEmail },
    frequencyLabel,
    primaryCauseLabel,
    scheduleStatus,
    nextDueDate,
    installmentAmount,
    currency,
    causeType,
    totalDonationAmount,
    nextDonationAmount,
  };
}

const AdminSchedulesPage = ({ embedded = false, refreshSignal = 0 }) => {
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  const { campaignOptions, formOptions, optionsLoading } = useCampaignFormOptions();

  // Forms follow the chosen campaign.
  const visibleForms = filters.campaignId
    ? formOptions.filter((form) => form.campaignId === filters.campaignId)
    : formOptions;

  const hasActiveFilters = Boolean(
    filters.q || filters.status || EXTRA_FILTER_KEYS.some((key) => filters[key])
  );

  function clearFilters() {
    setFilters((prev) => ({
      ...prev,
      page: "1",
      q: "",
      status: "",
      ...Object.fromEntries(EXTRA_FILTER_KEYS.map((key) => [key, ""])),
    }));
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const next = { ...DEFAULT_FILTERS };
    for (const key of URL_FILTER_KEYS) {
      if (sp.has(key)) {
        const raw = sp.get(key);
        if (raw !== null && canUseFromLink(key, raw)) next[key] = raw;
      }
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
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminSchedules({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          campaignId: filters.campaignId,
          formId: filters.formId,
          causeId: filters.causeId,
          designationId: filters.designationId,
          frequency: filters.frequency,
          nextDue: filters.nextDue,
          currency: filters.currencies,
          source: filters.site,
        });

        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeScheduleRow);
        setItems(normalized);
        setPagination(normalizePagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load recurring payments.");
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
    filters.campaignId,
    filters.formId,
    filters.causeId,
    filters.designationId,
    filters.frequency,
    filters.nextDue,
    filters.currencies,
    filters.site,
    debouncedQ,
    refreshKey,
    refreshSignal,
  ]);

  const currency = useMemo(() => String(items?.[0]?.currency || "USD"), [items]);

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={embedded ? "space-y-6" : "min-w-0 space-y-6 p-4 md:p-6"}>
      {embedded ? null : <SchedulesHeader onRefresh={refresh} refreshing={loading} />}

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <SchedulesFilters
        q={filters.q}
        status={filters.status}
        filters={filters}
        campaigns={campaignOptions}
        forms={visibleForms}
        optionsLoading={optionsLoading}
        onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
        onChangeCampaign={(next) =>
          setFilters((prev) => {
            const campaignId = String(next || "");
            const formStillValid = formOptions.some(
              (form) => form.value === prev.formId && (!campaignId || form.campaignId === campaignId)
            );
            return { ...prev, page: "1", campaignId, formId: formStillValid ? prev.formId : "" };
          })
        }
        sort={filters.sort}
        order={filters.order}
        hasActiveFilters={hasActiveFilters}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        onChangeSort={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onClearFilters={clearFilters}
      />

      <SchedulesTable
        items={items}
        loading={loading}
        pagination={pagination}
        currency={currency}
        sort={filters.sort}
        order={filters.order}
        onSort={(field) =>
          setFilters((prev) => ({
            ...prev,
            page: "1",
            sort: field,
            order: prev.sort === field ? (prev.order === "asc" ? "desc" : "asc") : "desc",
          }))
        }
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onPrevPage={() => setFilters((prev) => ({ ...prev, page: String(Math.max(1, currentPage - 1)) }))}
        onNextPage={() => setFilters((prev) => ({ ...prev, page: String(Math.min(totalPages, currentPage + 1)) }))}
        onPageChange={(next) => setFilters((prev) => ({ ...prev, page: String(next) }))}
        onPageSizeChange={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: String(next) }))}
      />
    </Wrapper>
  );
}

export default AdminSchedulesPage;