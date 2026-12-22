"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  getAdminFinanceAnalytics,
  getAdminReportFilterOptions,
  buildReportQuery,
} from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ReportFilterBar from "@/app/admin/components/reports/ReportFilterBar";
import CampaignPerformanceSection from "@/app/admin/components/reports/CampaignPerformanceSection";
import FundPerformanceSection from "@/app/admin/components/reports/FundPerformanceSection";
import AttributionSection from "@/app/admin/components/reports/AttributionSection";
import AnalyticsKpiCards from "./AnalyticsKpiCards";
import AnalyticsSectionNav from "./AnalyticsSectionNav";
import OverviewSection from "./OverviewSection";
import DevicesSection from "./DevicesSection";
import RecurringPlansSection from "./RecurringPlansSection";
import DayTimeHeatmap from "./DayTimeHeatmap";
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
    <div>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description ? (
        <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
      ) : null}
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
    getAdminReportFilterOptions()
      .then((res) => {
        if (!alive) return;
        setOptions(res?.data || {});
      })
      .catch(() => {
        // Filter dropdowns are optional; the analytics page still works without them.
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
        const res = await getAdminFinanceAnalytics(filters);
        if (!alive) return;
        setData(res?.data || null);
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load analytics.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, refreshSignal]);

  const currency = data?.currency || "USD";

  return (
    <div className="space-y-5">
      <AnalyticsKpiCards summary={data?.summary} loading={loading} />

      <ReportFilterBar
        filters={filters}
        options={options}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-xl border bg-card p-1 xl:hidden">
        <AnalyticsSectionNav />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_200px]">
        <div className="min-w-0 space-y-8">
          <section id="analytics-overview" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Overview"
              description="Total raised, zakat raised and donation amount distribution."
            />
            <OverviewSection
              overview={data?.overview}
              range={data?.range}
              currency={currency}
              loading={loading}
            />
          </section>

          <section id="analytics-designations" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Designations"
              description="Funds, designations and fundraising campaign performance."
            />
            <FundPerformanceSection data={data?.designations} loading={loading} />
            <CampaignPerformanceSection data={data?.campaigns} loading={loading} />
          </section>

          <section id="analytics-devices" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Devices"
              description="Donations by device type captured from the checkout request."
            />
            <DevicesSection data={data?.devices} loading={loading} currency={currency} />
          </section>

          <section id="analytics-recurring" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Recurring Plans"
              description="Active plans, monthly recurring revenue and plan types."
            />
            <RecurringPlansSection
              data={data?.recurring}
              loading={loading}
              currency={currency}
            />
          </section>

          <section id="analytics-day-time" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Day and Time"
              description="When paid donations are created during the week."
            />
            <DayTimeHeatmap data={data?.dayTime} loading={loading} currency={currency} />
          </section>

          <section id="analytics-source" className="scroll-mt-24">
            <AttributionSection
              data={data?.source}
              loading={loading}
              title="Source"
              description="Last-touch and first-touch source, medium and campaign."
            />
          </section>

          <section id="analytics-payment-methods" className="scroll-mt-24 space-y-4">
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

          <section id="analytics-geo" className="scroll-mt-24 space-y-4">
            <SectionHeading
              title="Geo"
              description="Donations grouped by the country saved on the donor address."
            />
            <GeoSection data={data?.geo} loading={loading} currency={currency} />
          </section>
        </div>

        <aside className="hidden xl:block">
          <div className="sticky top-4">
            <AnalyticsSectionNav />
          </div>
        </aside>
      </div>
    </div>
  );
};

export default FinanceAnalyticsTab;
