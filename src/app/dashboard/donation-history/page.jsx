"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { exportUserDonationsCsv, getUserDonationsList } from "@/services/donationService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterBar } from "./components/FilterBar";
import { DonationTable } from "./components/DonationTable";
import { DonationHistoryFallback } from "./components/DonationHistoryFallback";

function formatDate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

const DEFAULT_CAUSE_OPTIONS = [{ value: "all", label: "All Types" }];
const PAGE_SIZE = 20;

function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function DonationHistoryPage() {
  const [search, setSearch] = useState("");
  const [cause, setCause] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 1 });
  const [causeOptions, setCauseOptions] = useState(DEFAULT_CAUSE_OPTIONS);

  const debouncedSearch = useDebouncedValue(search, 300);

  // A new search or type filter always starts from the first page.
  const handleSearchChange = (next) => {
    setSearch(next);
    setPage(1);
  };

  const handleCauseChange = (next) => {
    setCause(next);
    setPage(1);
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getUserDonationsList({
          page: String(page),
          limit: String(PAGE_SIZE),
          q: debouncedSearch,
          filter: cause,
          sort: "date",
          order: "desc",
        });
        if (!alive) return;
        const data = res?.data?.data || res?.data || {};
        const nextItems = Array.isArray(data?.items) ? data.items : [];
        const rawCauses = res?.meta?.filters?.causes || res?.data?.meta?.filters?.causes || [];
        const rawPagination = res?.meta?.pagination || res?.data?.meta?.pagination || null;
        const pages = Math.max(1, Number(rawPagination?.pages) || 1);
        // Data can shrink (e.g. status change); keep the page inside range.
        if (page > pages) {
          setPage(pages);
          return;
        }
        setItems(nextItems);
        setPagination({
          page: Number(rawPagination?.page) || page,
          limit: Number(rawPagination?.limit) || PAGE_SIZE,
          total: Number(rawPagination?.total) || 0,
          pages,
        });
        const options = (Array.isArray(rawCauses) ? rawCauses : [])
          .map((c) => ({
            value: String(c?.key || "").trim(),
            label: `${String(c?.label || "Cause")}${
              typeof c?.count === "number" ? ` (${c.count})` : ""
            }`,
          }))
          .filter((option) => option.value);
        setCauseOptions(options.length ? options : DEFAULT_CAUSE_OPTIONS);
      } catch (e) {
        if (!alive) return;
        setItems([]);
        setPagination({ page: 1, limit: PAGE_SIZE, total: 0, pages: 1 });
        setCauseOptions(DEFAULT_CAUSE_OPTIONS);
        setError(e?.message || "Failed to load donations.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [debouncedSearch, cause, page]);

  const rows = useMemo(
    () =>
      (Array.isArray(items) ? items : []).map((it, idx) => ({
        // One row per payment now, so the payment id keeps the list keys unique.
        id: String(it?.transactionId || it?.id || it?.donationId || idx),
        donationId: String(it?.donationId || ""),
        transactionId: String(it?.transactionId || ""),
        date: formatDate(it?.date) || "—",
        campaign: String(it?.campaign?.name || "").trim() || "—",
        // Leave blank when the API didn't tell us, so we never show a wrong "One-time".
        typeKey: it?.type?.key ? String(it.type.key) : "",
        typeLabel: it?.type?.label ? String(it.type.label) : "",
        causes: (Array.isArray(it?.causes) ? it.causes : [])
          .map((c) => ({ id: String(c?.id || ""), name: String(c?.name || "").trim() }))
          .filter((c) => c.name),
        base: Number(it?.baseAmount ?? it?.amount ?? 0),
        tip: Number(it?.tipAmount ?? 0),
        total: Number(it?.totalAmount ?? it?.amount ?? 0),
        currency: String(it?.currency || "USD"),
        status: String(it?.status?.label || "").trim() || "—",
        statusKey: String(it?.status?.key || ""),
        addons: Array.isArray(it?.addons) ? it.addons : [],
      })),
    [items],
  );

  const handleExportCsv = async () => {
    try {
      const csv = await exportUserDonationsCsv({
        q: debouncedSearch,
        filter: cause,
        sort: "date",
        order: "desc",
      });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `donations-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e?.message || "Export failed.");
    }
  };

  return (
    <>
      <DashboardHeader
        title="Donation History"
        subtitle="View all your past donations"
        actions={
          <Button type="button" variant="outline" onClick={handleExportCsv} className="gap-2">
            <Download className="size-4" />
            Export CSV
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <FilterBar
          search={search}
          onSearchChange={handleSearchChange}
          cause={cause}
          onCauseChange={handleCauseChange}
          causeOptions={causeOptions}
        />

        <DonationTable loading={loading} rows={rows} onError={setError} />

        {pagination.pages > 1 ? (
          <Card className="flex flex-row flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="text-sm text-muted-foreground">
              {`Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                pagination.page * pagination.limit,
                pagination.total,
              )} of ${pagination.total} payments`}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                className="gap-1"
              >
                <ChevronLeft className="size-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page <span className="font-medium text-foreground">{pagination.page}</span> of{" "}
                <span className="font-medium text-foreground">{pagination.pages}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={pagination.page >= pagination.pages || loading}
                className="gap-1"
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </>
  );
}

const DonationHistory = () => (
  <Suspense fallback={<DonationHistoryFallback />}>
    <DonationHistoryPage />
  </Suspense>
);

export default DonationHistory;
