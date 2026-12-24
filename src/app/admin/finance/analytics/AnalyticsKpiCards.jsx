"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "./pluralize";

function Metric({ label, value, sub }) {
  return (
    <div className="min-w-0 rounded-lg bg-muted/40 px-3 py-3 sm:px-5 sm:py-4">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1.5 break-words text-xl font-semibold tracking-tight tabular-nums text-foreground sm:text-2xl">{value}</div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

const RANGE_LABELS = {
  today: "Today",
  mtd: "Month to date",
  ytd: "Year to date",
  last7: "Last 7 days",
  last30: "Last 30 days",
  last4weeks: "Last 4 weeks",
  last6months: "Last 6 months",
  last12months: "Last 12 months",
  quarter: "Quarter to date",
  all: "All time",
  custom: "Custom range",
};

function formatIsoDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function periodLabel(range) {
  if (!range || typeof range !== "object") return "";
  const label = RANGE_LABELS[String(range.kind || "").toLowerCase()] || "Selected period";
  const start = formatIsoDate(range.start);
  const end = formatIsoDate(range.end);
  if (String(range.kind).toLowerCase() === "all") {
    return end ? `${label} · through ${end} (UTC)` : `${label} (UTC)`;
  }
  if (!start && !end) return `${label} (UTC)`;
  if (!start || start === end) return `${label} · ${start || end} (UTC)`;
  return `${label} · ${start} – ${end} (UTC)`;
}

function SmallStat({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 break-words text-sm font-semibold tabular-nums text-foreground sm:mt-1">{value}</div>
    </div>
  );
}

const AnalyticsKpiCards = ({ summary, range, loading }) => {
  if (loading) {
    return (
      <Card className="gap-0 overflow-hidden py-0 ring-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-1">
          <Skeleton className="h-3.5 w-64 rounded-md" />
          <Skeleton className="h-3.5 w-28 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-2 p-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-muted/40 px-3 py-3 sm:px-5 sm:py-4">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="mt-2 h-7 w-24 rounded-md" />
              <Skeleton className="mt-2 h-3 w-full rounded-md" />
            </div>
          ))}
        </div>
        <div className="mx-2 mb-2 rounded-lg bg-muted/40 px-5 py-3">
          <Skeleton className="h-5 w-full rounded-md" />
        </div>
      </Card>
    );
  }

  const currency = summary?.currency || "USD";
  const kpis = summary?.kpis || {};
  const period = periodLabel(range || summary?.range);
  const donors = kpis.donors || { total: 0 };
  const money = (value) => formatCurrency(Number(value || 0), currency);

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-1 text-xs text-muted-foreground">
        <span>{period || "Selected period"}</span>
        <span>All amounts in {currency}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 p-2 lg:grid-cols-4">
        <Metric label="Total Committed" value={money(kpis.committed)} sub="Donations promised in period" />
        <Metric label="Collected" value={money(kpis.collected)} sub="Payments received" />
        <Metric
          label="Weekly Average"
          value={money(summary?.weeklyAverage)}
          sub="Committed per week"
        />
        <Metric
          label="Recurring Due This Month"
          value={money(kpis.mrr)}
          sub={`${pluralize(Number(kpis.mrrPayments || 0), "payment")} due`}
        />
      </div>
      <div className="mx-2 mb-2 grid grid-cols-2 gap-3 rounded-lg bg-muted/40 px-5 py-3 sm:grid-cols-4">
        <SmallStat label="Donations" value={Number(kpis.donationCount || 0).toLocaleString()} />
        <SmallStat label="Average Gift" value={money(kpis.averageGift)} />
        <SmallStat
          label="Active Recurring Plans"
          value={Number(kpis.activeSubscriptions || 0).toLocaleString()}
        />
        <SmallStat label="Donors" value={Number(donors.total || 0).toLocaleString()} />
      </div>
    </Card>
  );
};

export default AnalyticsKpiCards;
