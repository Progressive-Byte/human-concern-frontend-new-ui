"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function KpiCard({ label, value, sub }) {
  return (
    <Card className="gap-0 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-xl font-semibold text-foreground">{value}</div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </Card>
  );
}

const AnalyticsKpiCards = ({ summary, loading }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[96px] rounded-xl" />
        ))}
      </div>
    );
  }

  const currency = summary?.currency || "USD";
  const kpis = summary?.kpis || {};
  const money = (value) => formatCurrency(Number(value || 0), currency);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
      <KpiCard label="Total Raised" value={money(kpis.committed)} sub="Committed donations" />
      <KpiCard
        label="Weekly Average"
        value={money(summary?.weeklyAverage)}
        sub="Committed per week in range"
      />
      <KpiCard label="Collected" value={money(kpis.collected)} sub="Payments received" />
      <KpiCard
        label="Average Gift"
        value={money(kpis.averageGift)}
        sub={`${Number(kpis.donationCount || 0).toLocaleString()} donations`}
      />
      <KpiCard
        label="Active Recurring Plans"
        value={Number(kpis.activeSubscriptions || 0).toLocaleString()}
        sub="Running schedules"
      />
      <KpiCard label="MRR" value={money(kpis.mrr)} sub="Due this month" />
    </div>
  );
};

export default AnalyticsKpiCards;
