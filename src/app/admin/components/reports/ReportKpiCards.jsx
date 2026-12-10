"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function StatCard({ label, value, sub, accent = false }) {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift min-w-0 gap-0 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`hc-kpi-value mt-2 font-semibold ${accent ? "text-destructive" : "text-foreground"}`} title={String(value)}>
        {value}
      </div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </Card>
  );
}

function LoadingCard() {
  return <Skeleton className="h-[104px] rounded-xl" />;
}

const ReportKpiCards = ({ data, loading }) => {
  if (loading) {
    return (
      <section className="hc-kpi-grid">
        <LoadingCard /><LoadingCard /><LoadingCard /><LoadingCard />
      </section>
    );
  }

  const kpis = data?.kpis || {};
  const windows = data?.windows || {};
  const currency = data?.currency || "USD";

  const money = (v) => formatCurrency(Number(v || 0), currency);
  const donors = kpis.donors || { total: 0, new: 0, returning: 0 };

  return (
    <div className="space-y-4">
      <section className="hc-kpi-grid">
        <StatCard label="Committed" value={money(kpis.committed)} sub="Full value of paid donations" />
        <StatCard label="Collected" value={money(kpis.collected)} sub="Payments actually received" />
        <StatCard label="Donations" value={Number(kpis.donationCount || 0).toLocaleString()} sub="Paid invoices" />
        <StatCard label="Average donation" value={money(kpis.averageGift)} sub="Committed ÷ donations" />
      </section>

      <section className="hc-kpi-grid">
        {["today", "mtd", "ytd"].map((key) => {
          const w = windows[key] || {};
          return (
            <Card key={key} className="gap-0 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{key}</div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-lg font-semibold text-foreground">{money(w.committed)}</span>
                <span className="text-xs text-muted-foreground">{money(w.collected)} collected</span>
                <span className="text-xs text-muted-foreground">{Number(w.donationCount || 0).toLocaleString()} donations</span>
              </div>
            </Card>
          );
        })}
      </section>

      <section className="hc-kpi-grid">
        <StatCard
          label="One-time"
          value={money(kpis.oneTime?.amount)}
          sub={`${Number(kpis.oneTime?.count || 0).toLocaleString()} donations`}
        />
        <StatCard
          label="Recurring"
          value={money(kpis.recurring?.amount)}
          sub={`${Number(kpis.recurring?.count || 0).toLocaleString()} plans`}
        />
        <StatCard
          label="Active subscriptions"
          value={Number(kpis.activeSubscriptions || 0).toLocaleString()}
          sub="Recurring schedules running"
        />
        <StatCard label="MRR" value={money(kpis.mrr)} sub="Due this month" accent />
      </section>

      <section className="hc-kpi-grid">
        <StatCard label="Total donors" value={Number(donors.total || 0).toLocaleString()} sub="In the selected period" />
        <StatCard label="New donors" value={Number(donors.new || 0).toLocaleString()} sub="First donation in period" />
        <StatCard label="Returning donors" value={Number(donors.returning || 0).toLocaleString()} sub="Donated before too" />
      </section>
    </div>
  );
};

export default ReportKpiCards;
