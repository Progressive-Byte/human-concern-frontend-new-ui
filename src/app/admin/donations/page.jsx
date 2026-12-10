"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertIcon } from "@/components/common/SvgIcon";
import { getAdminTransactions, getAdminCampaigns, getAdminForms } from "@/services/admin";
import DonationsHeader from "./components/DonationsHeader";
import DonationsSummaryCards from "./components/DonationsSummaryCards";
import DonationsFilters from "./components/DonationsFilters";
import DonationsTable from "./components/DonationsTable";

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

function normalizeSummary(res) {
  const s = res?.meta?.summary || res?.data?.meta?.summary || res?.summary || res?.data?.summary || null;
  if (!s || typeof s !== "object") return null;
  return {
    totalTransactions: Number(s?.totalTransactions || 0),
    completedTransactions: Number(s?.completedTransactions || 0),
    totalAmount: Number(s?.totalAmount || 0),
    tipsCollected: Number(s?.tipsCollected || 0),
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

const AdminDonationsPage = () => {
  const [filters, setFilters] = useState({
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
  });

  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [campaignOptions, setCampaignOptions] = useState([]);
  const [formOptions, setFormOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalTransactions: 0,
    completedTransactions: 0,
    totalAmount: 0,
    tipsCollected: 0,
    currency: "USD",
  });
  const [summaryByCurrency, setSummaryByCurrency] = useState([]);

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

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
      setSummaryLoading(true);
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
        });

        if (!alive) return;

        const rawItems = normalizeItemsResponse(res);
        const normalized = (Array.isArray(rawItems) ? rawItems : []).map(normalizeDonation);
        setItems(normalized);
        const p = normalizePagination(res);
        setPagination(p);

        const s = normalizeSummary(res);
        const byCurrency = normalizeSummaryByCurrency(res);
        setSummaryByCurrency(byCurrency);
        if (s) {
          setSummary({ ...s, currency: byCurrency[0]?.currency || "USD" });
        } else {
          const completed = normalized.filter((d) =>
            ["completed", "succeeded"].includes(String(d?.statusLabel || d?.status || "").toLowerCase())
          ).length;
          const totalAmount = normalized.reduce((acc, d) => acc + Number(d?.amount || 0), 0);
          const tipsCollected = normalized.reduce((acc, d) => acc + Number(d?.tipAmount || 0), 0);
          const totalTransactions = Number(p?.total ?? normalized.length ?? 0);
          setSummary({ totalTransactions, completedTransactions: completed, totalAmount, tipsCollected, currency: "USD" });
        }
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load transactions.");
        setItems([]);
        setPagination(null);
        setSummary({ totalTransactions: 0, completedTransactions: 0, totalAmount: 0, tipsCollected: 0, currency: "USD" });
      } finally {
        if (!alive) return;
        setLoading(false);
        setSummaryLoading(false);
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
    debouncedQ,
    refreshKey,
  ]);

  const currency = String(summary?.currency || "USD");

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  // Forms cascade from the selected campaign (falls back to all forms).
  const visibleForms = filters.campaignId
    ? formOptions.filter((f) => f.campaignId === filters.campaignId)
    : formOptions;

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <DonationsHeader onRefresh={refresh} refreshing={loading} />

      {error ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
          <AlertIcon size={16} />
          <div className="text-sm text-red-600">{error}</div>
        </div>
      ) : null}

      <DonationsSummaryCards summary={summary} summaryByCurrency={summaryByCurrency} loading={summaryLoading} />

      <div className="hc-animate-fade-up hc-hover-lift rounded-2xl border border-solid border-[#E5E7EB] bg-white p-4">
        <DonationsFilters
          q={filters.q}
          status={filters.status}
          limit={filters.limit}
          datePreset={filters.datePreset}
          from={filters.from}
          to={filters.to}
          campaignId={filters.campaignId}
          formId={filters.formId}
          campaigns={campaignOptions}
          forms={visibleForms}
          campaignsLoading={optionsLoading}
          onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
          onChangeStatus={(next) => setFilters((prev) => ({ ...prev, page: "1", status: next }))}
          onChangeLimit={(next) => setFilters((prev) => ({ ...prev, page: "1", limit: next }))}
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
      </div>

      <DonationsTable
        items={items}
        loading={loading}
        pagination={pagination}
        currency={currency}
        onPrevPage={() => setFilters((prev) => ({ ...prev, page: String(Math.max(1, currentPage - 1)) }))}
        onNextPage={() => setFilters((prev) => ({ ...prev, page: String(Math.min(totalPages, currentPage + 1)) }))}
        showingLabel={(shown, total) => `Showing ${shown} of ${total} transactions`}
      />
    </main>
  );
}
export default AdminDonationsPage;