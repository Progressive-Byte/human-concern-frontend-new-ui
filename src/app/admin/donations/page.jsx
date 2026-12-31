"use client";

import { useEffect, useState } from "react";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAdminTransactions, getAdminCampaigns, getAdminForms } from "@/services/admin";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import DonationsHeader from "./components/DonationsHeader";
import DonationsFilters from "./components/DonationsFilters";
import DonationsTable from "./components/DonationsTable";

const DEFAULT_FILTERS = {
  page: "1",
  limit: "20",
  sort: "createdAt",
  order: "desc",
  q: "",
  status: "",
  campaignId: "",
  formId: "",
  datePreset: "all",
  from: "",
  to: "",
  causeId: "",
  designationId: "",
  paymentType: "",
  provider: "",
  // Sent to the API as `currency` and `source`. Other Finance tabs already use those two names in
  // the shared page link.
  currencies: "",
  site: "",
};

const MORE_FILTER_KEYS = ["causeId", "designationId", "paymentType", "provider", "currencies", "site"];

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

function toISODate(date) {
  try {
    return date.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function getPresetRange(preset) {
  const key = String(preset || "").toLowerCase();
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (key === "today") {
    const d = toISODate(end);
    return { from: d, to: d };
  }

  if (key === "last7") {
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return { from: toISODate(start), to: toISODate(end) };
  }

  if (key === "last30") {
    const start = new Date(end);
    start.setDate(start.getDate() - 29);
    return { from: toISODate(start), to: toISODate(end) };
  }

  if (key === "thismonth") {
    const start = new Date(end.getFullYear(), end.getMonth(), 1);
    return { from: toISODate(start), to: toISODate(end) };
  }

  return { from: "", to: "" };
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

  const page = Number(p?.page ?? p?.currentPage ?? 1);
  const limit = Number(p?.limit ?? p?.pageSize ?? 20);
  const total = Number(p?.total ?? p?.totalItems ?? 0);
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

/* Per-currency money rows from the API; the frontend must not add USD and CAD together. */
function normalizeSummaryByCurrency(res) {
  const rows = res?.meta?.summaryByCurrency || res?.data?.meta?.summaryByCurrency || [];
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    currency: String(r?.currency || "USD"),
    totalAmount: Number(r?.totalAmount || 0),
    tipsCollected: Number(r?.tipsCollected || 0),
    totalFees: Number(r?.totalFees || 0),
    netCollected: Number(r?.netCollected || 0),
  }));
}

function normalizeDonation(raw) {
  const id = String(raw?.id || raw?._id || "");
  const donationId = String(raw?.donationId || "");
  const provider = String(raw?.provider || "");
  const providerTransactionId = String(raw?.providerTransactionId || "");
  const amount = typeof raw?.amount === "number" ? raw.amount : Number(raw?.amount || 0);
  const tipAmount = typeof raw?.tipAmount === "number" ? raw.tipAmount : Number(raw?.tipAmount || 0);
  const currency = String(raw?.currency || "USD");
  const status = String(raw?.status || "").toLowerCase();
  const statusLabel = String(raw?.statusLabel || "").toLowerCase();
  const reconciled = Boolean(raw?.reconciled ?? false);
  const createdAt = raw?.createdAt || null;

  const donorDisplay = raw?.donorDisplay && typeof raw.donorDisplay === "object" ? raw.donorDisplay : null;
  const donorLabel = String(donorDisplay?.label || "—");
  const donorEmail = String(donorDisplay?.email || "");
  const donorOrganization = String(donorDisplay?.organization || "");
  const marketingConsent = donorDisplay?.marketingConsent === true;

  const campaignName = String(raw?.campaignName || "").trim();
  const formName = String(raw?.formName || "").trim();
  const causeLabel = String(raw?.causeLabel || "—");
  const causeType = String(raw?.causeType || "");

  const addons = (Array.isArray(raw?.addons) ? raw.addons : [])
    .filter((a) => a && typeof a === "object")
    .map((a) => ({
      addOnId: String(a?.addOnId || ""),
      name: String(a?.name || ""),
      amount: Number(a?.amount || 0),
      inputValues: a?.inputValues && typeof a.inputValues === "object" ? a.inputValues : {},
    }));

  const causeAllocations = (Array.isArray(raw?.causeAllocations) ? raw.causeAllocations : [])
    .filter((a) => a && typeof a === "object")
    .map((a) => ({
      causeId: String(a?.causeId || ""),
      label: String(a?.label || ""),
      fundCode: String(a?.fundCode || ""),
      amount: Number(a?.amount || 0),
      // Kept so the breakdown modal can tell add-on rows (charged on top of the gift) from gift
      // allocations. Dropping them here made the modal's base amount read as the full charge.
      isAddOn: a?.isAddOn === true,
      addOnId: String(a?.addOnId || ""),
    }));

  return {
    id,
    donationId,
    provider,
    providerTransactionId,
    donor: { name: donorLabel, email: donorEmail, organization: donorOrganization },
    marketingConsent,
    campaignName,
    formName,
    source: String(raw?.source || ""),
    causeLabel,
    causeType,
    causeAllocations,
    amount,
    tipAmount,
    // Processor fee / net, captured when the payment settles; shown in the breakdown modal.
    fees: Number(raw?.fees || 0),
    netAmount: Number(raw?.netAmount || 0),
    platformTipPercent: raw?.platformTipPercent ?? null,
    installmentIndex: raw?.installmentIndex ?? null,
    installmentCount: raw?.installmentCount ?? null,
    openEnded: raw?.openEnded === true || raw?.donation?.openEnded === true,
    addons,
    currency,
    status,
    statusLabel,
    reconciled,
    createdAt,
  };
}

const AdminDonationsPage = ({ embedded = false, refreshSignal = 0 }) => {
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [campaignOptions, setCampaignOptions] = useState([]);
  const [formOptions, setFormOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [summary, setSummary] = useState({ currency: "USD" });

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.status ||
      filters.campaignId ||
      filters.formId ||
      filters.datePreset !== "all" ||
      filters.from ||
      filters.to ||
      MORE_FILTER_KEYS.some((key) => filters[key])
  );

  function clearFilters() {
    setFilters((prev) => ({
      ...prev,
      page: "1",
      q: "",
      status: "",
      campaignId: "",
      formId: "",
      datePreset: "all",
      from: "",
      to: "",
      ...Object.fromEntries(MORE_FILTER_KEYS.map((key) => [key, ""])),
    }));
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const next = { ...DEFAULT_FILTERS };
    for (const key of URL_FILTER_KEYS) {
      if (sp.has(key)) {
        const raw = sp.get(key);
        if (raw !== null) next[key] = raw;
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
    setOptionsLoading(true);

    Promise.all([
      getAdminCampaigns({ page: "1", limit: "200", order: "desc", options: true }),
      getAdminForms({ page: "1", limit: "500", order: "desc", options: true }),
    ])
      .then(([campaignsRes, formsRes]) => {
        if (!alive) return;

        const cItems = campaignsRes?.data?.items || campaignsRes?.items || [];
        const fItems = formsRes?.data?.items || formsRes?.items || [];

        setCampaignOptions(
          (Array.isArray(cItems) ? cItems : [])
            .map((c) => ({
              value: String(c?.id || c?._id || ""),
              label: String(c?.name || c?.slug || "—"),
            }))
            .filter((o) => o.value)
        );

        setFormOptions(
          (Array.isArray(fItems) ? fItems : [])
            .map((f) => ({
              value: String(f?.id || f?._id || ""),
              label: String(f?.name || f?.title || "—"),
              campaignId: String(f?.campaignId || f?.campaign?._id || f?.campaign || ""),
            }))
            .filter((o) => o.value)
        );
      })
      .catch(() => {
        if (!alive) return;
        setCampaignOptions([]);
        setFormOptions([]);
      })
      .finally(() => {
        if (alive) setOptionsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminTransactions({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          status: filters.status,
          campaignId: filters.campaignId || undefined,
          formId: filters.formId || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
          causeId: filters.causeId,
          designationId: filters.designationId,
          paymentType: filters.paymentType,
          provider: filters.provider,
          currency: filters.currencies,
          source: filters.site,
        });

        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeDonation);
        setItems(normalized);
        const p = normalizePagination(res);
        setPagination(p);

        const byCurrency = normalizeSummaryByCurrency(res);
        setSummary({ currency: byCurrency[0]?.currency || "USD" });
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load transactions.");
        setItems([]);
        setPagination(null);
        setSummary({ currency: "USD" });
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
    filters.from,
    filters.to,
    filters.causeId,
    filters.designationId,
    filters.paymentType,
    filters.provider,
    filters.currencies,
    filters.site,
    debouncedQ,
    refreshKey,
    refreshSignal,
  ]);

  const currency = String(summary?.currency || "USD");

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  // Forms cascade from the selected campaign (falls back to all forms).
  const visibleForms = filters.campaignId
    ? formOptions.filter((f) => f.campaignId === filters.campaignId)
    : formOptions;

  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={embedded ? "space-y-6" : "min-w-0 space-y-6 p-4 md:p-6"}>
      {embedded ? null : <DonationsHeader onRefresh={refresh} refreshing={loading} />}

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <DonationsFilters
        q={filters.q}
        status={filters.status}
        datePreset={filters.datePreset}
        from={filters.from}
        to={filters.to}
        campaignId={filters.campaignId}
        formId={filters.formId}
        moreFilters={filters}
        onChangeMoreFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch, page: "1" }))}
        sort={filters.sort}
        order={filters.order}
        campaigns={campaignOptions}
        forms={visibleForms}
        campaignsLoading={optionsLoading}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        viewControls={
          <TableColumnPicker tableKey="donations" columns={getTableColumns("donations")} />
        }
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
        onChangeCampaign={(next) =>
          setFilters((prev) => {
            const campaignId = String(next || "");
            const formStillValid = formOptions.some(
              (f) => f.value === prev.formId && (!campaignId || f.campaignId === campaignId)
            );
            return { ...prev, page: "1", campaignId, formId: formStillValid ? prev.formId : "" };
          })
        }
        onChangeForm={(next) => setFilters((prev) => ({ ...prev, page: "1", formId: String(next || "") }))}
        onChangeSort={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        onChangeDatePreset={(next) => {
          const key = String(next || "all");
          if (key === "custom") {
            setFilters((prev) => ({ ...prev, page: "1", datePreset: "custom" }));
            return;
          }
          if (key === "all") {
            setFilters((prev) => ({ ...prev, page: "1", datePreset: "all", from: "", to: "" }));
            return;
          }
          const range = getPresetRange(key);
          setFilters((prev) => ({ ...prev, page: "1", datePreset: key, from: range.from, to: range.to }));
        }}
        onChangeFrom={(next) => setFilters((prev) => ({ ...prev, page: "1", datePreset: "custom", from: next }))}
        onChangeTo={(next) => setFilters((prev) => ({ ...prev, page: "1", datePreset: "custom", to: next }))}
      />

      <DonationsTable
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
            order: prev.sort === field && prev.order === "desc" ? "asc" : "desc",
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
export default AdminDonationsPage;