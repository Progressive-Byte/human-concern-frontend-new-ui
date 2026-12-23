"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "./pluralize";

function Metric({ label, value, sub }) {
  return (
    <div className="rounded-lg bg-muted/40 px-5 py-4">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">{value}</div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

function SmallStat({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 sm:block">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold tabular-nums text-foreground sm:mt-1">{value}</div>
    </div>
  );
}

const AnalyticsKpiCards = ({ summary, loading }) => {
  if (loading) {
    return (
      <Card className="gap-0 overflow-hidden py-0 ring-0">
        <div className="grid grid-cols-2 gap-2 p-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-muted/40 px-5 py-4">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="mt-2 h-7 w-28 rounded-md" />
              <Skeleton className="mt-2 h-3 w-32 rounded-md" />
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
  const donors = kpis.donors || { total: 0 };
  const money = (value) => formatCurrency(Number(value || 0), currency);

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Total Raised" value={money(kpis.committed)} sub="Committed donations" />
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
