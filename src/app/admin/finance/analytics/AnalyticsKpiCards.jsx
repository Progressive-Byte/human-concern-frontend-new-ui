"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function MainKpiCard({ label, value, sub }) {
  return (
    <Card size="sm" className="gap-0 py-4">
      <CardHeader className="px-4">
        <CardDescription className="text-xs font-medium uppercase tracking-wide">{label}</CardDescription>
        <CardTitle className="text-xl font-semibold">{value}</CardTitle>
        {sub ? <CardDescription className="text-xs">{sub}</CardDescription> : null}
      </CardHeader>
    </Card>
  );
}

function SmallStat({ label, value }) {
  return (
    <div className="min-w-0">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}

const AnalyticsKpiCards = ({ summary, loading }) => {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[112px] rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[68px] rounded-xl" />
      </div>
    );
  }

  const currency = summary?.currency || "USD";
  const kpis = summary?.kpis || {};
  const donors = kpis.donors || { total: 0 };
  const money = (value) => formatCurrency(Number(value || 0), currency);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MainKpiCard label="Total Raised" value={money(kpis.committed)} sub="Committed donations" />
        <MainKpiCard
          label="Weekly Average"
          value={money(summary?.weeklyAverage)}
          sub="Committed per week in range"
        />
        <MainKpiCard label="Collected" value={money(kpis.collected)} sub="Payments received" />
        <MainKpiCard label="MRR" value={money(kpis.mrr)} sub="Due this month" />
      </div>

      <Card size="sm" className="gap-0 py-3">
        <div className="grid grid-cols-2 gap-4 px-4 sm:grid-cols-4">
          <SmallStat label="Donations" value={Number(kpis.donationCount || 0).toLocaleString()} />
          <SmallStat label="Average Gift" value={money(kpis.averageGift)} />
          <SmallStat
            label="Active Recurring Plans"
            value={Number(kpis.activeSubscriptions || 0).toLocaleString()}
          />
          <SmallStat label="Donors" value={Number(donors.total || 0).toLocaleString()} />
        </div>
      </Card>
    </div>
  );
};

export default AnalyticsKpiCards;
