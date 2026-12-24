"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { formatCurrency } from "@/utils/helpers";
import { SUPPORTED_FORM_CURRENCY_OPTIONS } from "@/utils/currencies";
import { getAdminCampaigns, getAdminForms, getAdminFundBreakdown } from "@/services/admin";
import FundBreakdownHeader from "./components/FundBreakdownHeader";
import FundBreakdownFilters from "./components/FundBreakdownFilters";
import FundBreakdownTable from "./components/FundBreakdownTable";

const DEFAULT_FILTERS = {
  page: "1",
  limit: "20",
  sort: "amount",
  order: "desc",
  q: "",
  currency: "",
  campaignIds: [],
  formIds: [],
  from: "",
  to: "",
};

const URL_FILTER_KEYS = Object.keys(DEFAULT_FILTERS);
const LIST_FILTER_KEYS = new Set(["campaignIds", "formIds"]);

function parseListParam(value) {
  return String(value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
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
  const totalPages = Number(
    p?.totalPages ?? (Number.isFinite(limit) && limit > 0 ? Math.ceil(total / limit) : 1)
  );

  return {
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : 0,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
  };
}

function normalizeFundRow(raw) {
  const amountsByCurrency = Array.isArray(raw?.amountsByCurrency)
    ? raw.amountsByCurrency
        .map((item) => ({
          currency: String(item?.currency || ""),
          amount: Number(item?.amount || 0),
        }))
        .filter((item) => item.currency)
    : [];

  return {
    fundCode: String(raw?.fundCode ?? ""),
    currency: String(raw?.currency || ""),
    amountsByCurrency,
    amount: Number(raw?.amount || 0),
    payments: Number(raw?.payments || 0),
    donationCount: Number(raw?.donationCount || 0),
    uniqueDonors: Number(raw?.uniqueDonors || 0),
    formsCount: Number(raw?.formsCount || 0),
    campaignsCount: Number(raw?.campaignsCount || 0),
    causes: Array.isArray(raw?.causes) ? raw.causes.filter(Boolean).map(String) : [],
    lastPaymentAt: raw?.lastPaymentAt || null,
  };
}

const AdminFundBreakdownPage = ({ embedded = false, refreshSignal = 0 }) => {
  const router = useRouter();
  const [filters, setFilters] = useState(() => ({ ...DEFAULT_FILTERS }));
  const [urlReady, setUrlReady] = useState(false);
  const debouncedQ = useDebouncedValue(filters.q, 300);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [campaignOptions, setCampaignOptions] = useState([]);
  const [allFormOptions, setAllFormOptions] = useState([]);

  // Filter option lists — loaded once; the form list cascades from the campaign selection.
  useEffect(() => {
    let alive = true;

    async function loadOptions() {
      try {
        const [campaignRes, formRes] = await Promise.all([
          getAdminCampaigns({ page: "1", limit: "200" }),
          getAdminForms({ page: "1", limit: "500" }),
        ]);
        if (!alive) return;

        setCampaignOptions(
          normalizeItemsResponse(campaignRes)
            .map((c) => ({ value: String(c?.id || c?._id || ""), label: String(c?.name || "Untitled campaign") }))
            .filter((option) => option.value)
        );

        setAllFormOptions(
          normalizeItemsResponse(formRes)
            .map((f) => ({
              value: String(f?.id || f?._id || ""),
              label: String(f?.name || "Untitled form"),
              campaignId: String(f?.campaignId || f?.campaign?.id || f?.campaign?._id || ""),
            }))
            .filter((option) => option.value)
        );
      } catch {
        // The dropdowns degrade to empty; the breakdown table still works.
      }
    }

    loadOptions();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const next = { ...DEFAULT_FILTERS };
    for (const key of URL_FILTER_KEYS) {
      if (!sp.has(key)) continue;
      const raw = sp.get(key);
      if (raw === null) continue;
      next[key] = LIST_FILTER_KEYS.has(key) ? parseListParam(raw) : raw;
    }
    setFilters(next);
    setUrlReady(true);
  }, []);

  useEffect(() => {
    if (!urlReady || typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const key of URL_FILTER_KEYS) {
      const value = filters[key];
      const defaultValue = DEFAULT_FILTERS[key];
      const isList = LIST_FILTER_KEYS.has(key);
      const isDefault = isList
        ? Array.isArray(value) && value.length === 0
        : String(value ?? "") === String(defaultValue ?? "");
      if (isDefault) {
        sp.delete(key);
      } else {
        sp.set(key, isList ? value.join(",") : String(value));
      }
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
        const res = await getAdminFundBreakdown({
          page: filters.page,
          limit: filters.limit,
          sort: filters.sort,
          order: filters.order,
          q: debouncedQ,
          currency: filters.currency,
          campaignIds: filters.campaignIds,
          formIds: filters.formIds,
          from: filters.from,
          to: filters.to,
        });

        if (!alive) return;

        setItems(normalizeItemsResponse(res).map(normalizeFundRow));
        setPagination(normalizePagination(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load the fund breakdown.");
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
    filters.currency,
    filters.campaignIds,
    filters.formIds,
    filters.from,
    filters.to,
    debouncedQ,
    refreshKey,
    refreshSignal,
    urlReady,
  ]);

  const formOptions = useMemo(() => {
    if (!filters.campaignIds.length) return allFormOptions;
    return allFormOptions.filter((option) => filters.campaignIds.includes(option.campaignId));
  }, [allFormOptions, filters.campaignIds]);

  const currencyOptions = useMemo(() => {
    const codes = new Set(SUPPORTED_FORM_CURRENCY_OPTIONS.map((option) => option.code));
    items.forEach((row) => {
      if (row.currency) codes.add(row.currency);
      (row.amountsByCurrency || []).forEach((item) => {
        if (item.currency) codes.add(item.currency);
      });
    });
    if (filters.currency) codes.add(filters.currency);
    return Array.from(codes).sort();
  }, [items, filters.currency]);

  const formatAmount = (amount, curr) => formatCurrency(Number(amount || 0), String(curr || "USD"));

  function openFund(row) {
    const q = new URLSearchParams();
    // No currency in the URL: the detail page shows the fund's money per currency.
    if (filters.from) q.set("from", filters.from);
    if (filters.to) q.set("to", filters.to);
    if (filters.campaignIds.length) q.set("campaignIds", filters.campaignIds.join(","));
    if (filters.formIds.length) q.set("formIds", filters.formIds.join(","));
    const segment = encodeURIComponent(String(row?.fundCode || "unassigned"));
    router.push(`/admin/fund-breakdown/${segment}?${q.toString()}`);
  }

  function refresh() {
    setRefreshKey((value) => value + 1);
  }

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.from ||
    filters.to ||
    filters.currency ||
    filters.campaignIds.length ||
    filters.formIds.length ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.order !== DEFAULT_FILTERS.order
  );

  function clearFilters() {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, limit: prev.limit }));
  }

  const currentPage = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={embedded ? "space-y-6" : "min-w-0 space-y-6 p-4 md:p-6"}>
      {embedded ? null : <FundBreakdownHeader onRefresh={refresh} refreshing={loading} />}

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <FundBreakdownFilters
        q={filters.q}
        onChangeQ={(next) => setFilters((prev) => ({ ...prev, page: "1", q: next }))}
        from={filters.from}
        onChangeFrom={(next) => setFilters((prev) => ({ ...prev, page: "1", from: next }))}
        to={filters.to}
        onChangeTo={(next) => setFilters((prev) => ({ ...prev, page: "1", to: next }))}
        sort={filters.sort}
        order={filters.order}
        onChangeSort={(field, order) =>
          setFilters((prev) => ({ ...prev, page: "1", sort: field, order }))
        }
        currency={filters.currency}
        currencies={currencyOptions}
        onChangeCurrency={(next) => setFilters((prev) => ({ ...prev, page: "1", currency: next }))}
        campaigns={campaignOptions}
        campaignIds={filters.campaignIds}
        onChangeCampaignIds={(next) => setFilters((prev) => ({ ...prev, page: "1", campaignIds: next }))}
        forms={formOptions}
        formIds={filters.formIds}
        onChangeFormIds={(next) => setFilters((prev) => ({ ...prev, page: "1", formIds: next }))}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      <FundBreakdownTable
        items={items}
        loading={loading}
        pagination={pagination}
        formatAmount={formatAmount}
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
        onOpen={openFund}
      />
    </Wrapper>
  );
};

export default AdminFundBreakdownPage;
