"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  getAdminFinanceAnalytics,
  getAdminReportFilterOptions,
  buildReportQuery,
} from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import AnalyticsFilterBar from "./AnalyticsFilterBar";
import AnalyticsKpiCards from "./AnalyticsKpiCards";
import AnalyticsSectionNav from "./AnalyticsSectionNav";
import OverviewSection from "./OverviewSection";
import DesignationsSection from "./DesignationsSection";
import DevicesSection from "./DevicesSection";
import RecurringPlansSection from "./RecurringPlansSection";
import DayTimeHeatmap from "./DayTimeHeatmap";
import SourceSection from "./SourceSection";
import PaymentMethodsSection from "./PaymentMethodsSection";
import GeoSection from "./GeoSection";

const FILTER_KEYS = [
  "range", "from", "to", "campaignId", "formId", "fundCode", "designationId",
  "bucket", "device", "touch", "source", "medium", "campaign", "term", "content",
  "donationType", "transactionStatus", "donationId", "donorId", "email",
  "paymentTransactionId", "currency",
];

function SectionHeading({ title, description }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="h-4 w-1 rounded-full bg-primary" />
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      </div>
      {description ? <p className="pl-3 text-xs text-muted-foreground">{description}</p> : null}
    </div>
  );
}

const FinanceAnalyticsTab = ({ refreshSignal = 0 }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => {
    const out = {};
    for (const key of FILTER_KEYS) {
      const value = searchParams.get(key);
      if (value) out[key] = value;
    }
    if (!out.range) out.range = "mtd";
    return out;
  }, [searchParams]);

  const filterKey = useMemo(() => buildReportQuery(filters), [filters]);

  const [options, setOptions] = useState({
    campaigns: [],
    funds: [],
    designations: [],
    sources: [],
    mediums: [],
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [optionsError, setOptionsError] = useState("");
  const [optionsRetryKey, setOptionsRetryKey] = useState(0);

  const updateFilters = useCallback(
    (patch) => {
      const next = { ...filters, ...patch };
      Object.keys(next).forEach((key) => {
        if (!next[key]) delete next[key];
      });
      const params = new URLSearchParams(searchParams.toString());
      FILTER_KEYS.forEach((key) => params.delete(key));
      Object.entries(next).forEach(([key, value]) => {
        const text = value === undefined || value === null ? "" : String(value).trim();
        if (text) params.set(key, text);
      });
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router, searchParams]
  );

  const resetFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    FILTER_KEYS.forEach((key) => params.delete(key));
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    let alive = true;
    setOptionsError("");
    getAdminReportFilterOptions()
      .then((res) => {
        if (!alive) return;
        setOptions(res?.data || {});
      })
      .catch(() => {
        if (!alive) return;
        setOptionsError("Filter options failed to load.");
      });
    return () => {
      alive = false;
    };
  }, [optionsRetryKey]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminFinanceAnalytics(filters);
        if (!alive) return;
        setData(res?.data || null);
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load analytics.");
        setData(null);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, refreshSignal, retryKey]);

  const currency = data?.currency || "USD";

  return (
    <div className="-mx-4 -mb-4 -mt-2 space-y-4 bg-muted/40 px-4 pb-6 pt-4 md:-mx-6 md:-mb-6 md:px-6">
      <AnalyticsFilterBar
        filters={filters}
        options={options}
        onChange={updateFilters}
        onReset={resetFilters}
        optionsError={optionsError}
        onRetryOptions={() => setOptionsRetryKey((key) => key + 1)}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {!error ? (
        <>
          <AnalyticsKpiCards summary={data?.summary} range={data?.range} loading={loading} />

          <div className="sticky top-2 z-20 rounded-xl bg-card p-1 ring-0 xl:hidden">
            <AnalyticsSectionNav />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_180px]">
        <div className="min-w-0 space-y-8">
          <section id="analytics-overview" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Overview"
              description="Key totals and donation trend in the selected period."
            />
            <OverviewSection
              overview={data?.overview}
              range={data?.range}
              currency={currency}
              loading={loading}
              totalRaised={data?.summary?.kpis?.committed || 0}
            />
          </section>

          <section id="analytics-designations" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Funds & campaigns"
              description="Donations by fund and campaign."
            />
            <DesignationsSection
              designations={data?.designations}
              campaigns={data?.campaigns}
              loading={loading}
              currency={currency}
            />
          </section>

          <section id="analytics-devices" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Devices"
              description="Donations by device type from checkout."
            />
            <DevicesSection data={data?.devices} loading={loading} currency={currency} />
          </section>

          <section id="analytics-recurring" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Recurring Plans"
              description="Active plans right now and plan activity in the selected period."
            />
            <RecurringPlansSection
              data={data?.recurring}
              loading={loading}
              currency={currency}
            />
          </section>

          <section id="analytics-day-time" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Day and Time"
              description="Paid donations by day and hour (UTC). Darker cells mean more raised."
            />
            <DayTimeHeatmap data={data?.dayTime} loading={loading} currency={currency} />
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section id="analytics-source" className="min-w-0 scroll-mt-24 space-y-3">
              <SectionHeading
                title="Source"
                description="Where the donor first came from and where they came from on this donation."
              />
              <SourceSection data={data?.source} loading={loading} currency={currency} />
            </section>

            <section id="analytics-payment-methods" className="min-w-0 scroll-mt-24 space-y-3">
              <SectionHeading
                title="Payment Methods"
                description="Donations grouped by payment provider."
              />
              <PaymentMethodsSection
                data={data?.paymentMethods}
                loading={loading}
                currency={currency}
              />
            </section>
          </div>

          <section id="analytics-geo" className="scroll-mt-24 space-y-3">
            <SectionHeading
              title="Geo"
              description="Donations grouped by the country saved on the donor address."
            />
            <GeoSection data={data?.geo} loading={loading} currency={currency} />
          </section>
        </div>

            <aside className="hidden xl:block">
              <div className="sticky top-4 rounded-xl bg-card p-3">
                <AnalyticsSectionNav />
              </div>
            </aside>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default FinanceAnalyticsTab;
