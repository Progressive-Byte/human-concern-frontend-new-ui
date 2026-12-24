"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function plural(count, word) {
  const n = Number(count || 0);
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-40 rounded-md" />
      </div>
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

function BreakdownRow({ title, subtitle, amount, currency, meta }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3 sm:items-center">
      <div className="min-w-0">
        <div className="break-words text-sm font-semibold text-foreground sm:truncate">{title}</div>
        {subtitle ? <div className="mt-1 break-words text-xs text-muted-foreground sm:truncate">{subtitle}</div> : null}
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-semibold tabular-nums text-foreground">{formatCurrency(amount, currency || "USD")}</div>
        {meta ? <div className="mt-1 text-xs text-muted-foreground">{meta}</div> : null}
      </div>
    </div>
  );
}

const DonorFundBreakdownCard = ({ breakdown, loading }) => {
  if (loading) return <SkeletonCard />;

  const funds = Array.isArray(breakdown?.funds) ? breakdown.funds : [];
  const campaigns = Array.isArray(breakdown?.campaigns) ? breakdown.campaigns : [];
  const forms = Array.isArray(breakdown?.forms) ? breakdown.forms : [];
  const total = Number(breakdown?.summary?.totalAmountUsd || 0);
  const hasAny = funds.length > 0 || campaigns.length > 0 || forms.length > 0;

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="flex flex-col gap-1 px-5 pt-4 pb-1 sm:flex-row sm:items-start sm:justify-between">
        <CardTitle className="text-base">Giving Breakdown</CardTitle>
        <div className="text-sm font-medium text-muted-foreground">
          Total (USD): {formatCurrency(total, "USD")}
        </div>
      </CardHeader>

      {!hasAny ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>No giving breakdown yet.</EmptyDescription>
        </Empty>
      ) : (
        <CardContent className="space-y-5 px-5 pt-3 pb-5">
          {funds.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">Funds</h3>
              <div className="space-y-2">
                {funds.map((row, idx) => {
                  const causeNames = Array.isArray(row.labels) ? row.labels.filter(Boolean).join(", ") : "";
                  return (
                    <BreakdownRow
                      key={`${row.fundCode || "unassigned"}-${row.currency || ""}-${idx}`}
                      title={row.fundCode ? `Fund ${row.fundCode}` : "Unassigned"}
                      subtitle={causeNames || undefined}
                      amount={row.amount}
                      currency={row.currency}
                      meta={plural(row.payments || 0, "payment")}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}

          {campaigns.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">Campaigns</h3>
              <div className="space-y-2">
                {campaigns.map((row, idx) => (
                  <BreakdownRow
                    key={`${row.id || row.name || "campaign"}-${idx}`}
                    title={row.name || "Unassigned"}
                    subtitle={`${plural(row.donationCount || 0, "donation")} · ${plural(row.payments || 0, "payment")}`}
                    amount={row.amount}
                    currency={row.currency}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {forms.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-muted-foreground">Forms</h3>
              <div className="space-y-2">
                {forms.map((row, idx) => (
                  <BreakdownRow
                    key={`${row.id || row.name || "form"}-${idx}`}
                    title={row.name || "Unassigned"}
                    subtitle={`${plural(row.donationCount || 0, "donation")} · ${plural(row.payments || 0, "payment")}`}
                    amount={row.amount}
                    currency={row.currency}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </CardContent>
      )}
    </Card>
  );
};

export default DonorFundBreakdownCard;
