"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function Stat({ label, value, sub }) {
  return (
    <Card className="min-w-0 gap-0 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="hc-kpi-value mt-2 font-semibold text-foreground" title={String(value)}>{value}</div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </Card>
  );
}

const CampaignSummaryCards = ({ data, loading, extra = null }) => {
  if (loading || !data) {
    return (
      <section className="hc-kpi-grid">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-[100px] rounded-xl" />
        ))}
      </section>
    );
  }

  const s = data.summary || {};
  const currency = data.currency || "USD";
  const money = (v) => formatCurrency(Number(v || 0), currency);

  return (
    <section className="hc-kpi-grid">
      <Stat
        label="Goal"
        value={s.goal === null || s.goal === undefined ? "No target set" : money(s.goal)}
        sub={s.goal === null || s.goal === undefined ? "Campaign goal is optional" : `${s.percentAchieved ?? 0}% achieved`}
      />
      <Stat label="Amount raised" value={money(s.collected)} sub="Payments received" />
      <Stat
        label="Committed"
        value={money(s.committed)}
        sub="Full value incl. recurring plans"
      />
      <Stat
        label="Remaining"
        value={s.remaining === null || s.remaining === undefined ? "—" : money(s.remaining)}
        sub={s.goal === null ? "No target set" : "Goal minus raised"}
      />

      <Stat label="Donations" value={Number(s.donationCount || 0).toLocaleString()} sub="Paid invoices" />
      <Stat
        label="Donors"
        value={Number(s.donorCount || 0).toLocaleString()}
        sub={`${Number(s.newDonors || 0).toLocaleString()} new · ${Number(s.returningDonors || 0).toLocaleString()} returning`}
      />
      <Stat label="Average donation" value={money(s.averageGift)} sub="Committed ÷ donations" />
      <Stat
        label="One-time / Recurring"
        value={`${money(s.oneTime?.amount)} / ${money(s.recurring?.amount)}`}
        sub={`${Number(s.oneTime?.count || 0).toLocaleString()} one-time · ${Number(s.recurring?.count || 0).toLocaleString()} recurring`}
      />
      {extra}
    </section>
  );
};

export { Stat };
export default CampaignSummaryCards;
