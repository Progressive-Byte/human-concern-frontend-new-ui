"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ShareList from "./ShareList";

const STATUSES = [
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "unknown", label: "Unknown" },
];

function StatTile({ label, value, sub }) {
  return (
    <div className="rounded-lg bg-muted/40 px-5 py-4">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1.5 text-xl font-semibold tracking-tight text-foreground">{value}</div>
      {sub ? <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

const RecurringPlansSection = ({ data, loading, currency = "USD" }) => {
  if (loading) {
    return (
      <Card className="gap-0 overflow-hidden py-0 ring-0">
        <CardHeader className="px-5 py-4">
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="h-3.5 w-64 rounded-md" />
        </CardHeader>
        <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-muted/40 px-5 py-4">
              <Skeleton className="h-3.5 w-20 rounded-md" />
              <Skeleton className="mt-2 h-6 w-24 rounded-md" />
            </div>
          ))}
        </div>
        <div className="space-y-3 p-5">
          <Skeleton className="h-8 w-full rounded-md" />
          <Skeleton className="h-8 w-full rounded-md" />
        </div>
      </Card>
    );
  }

  const money = (value) => formatCurrency(Number(value || 0), currency);
  const statusCounts = data?.statusCounts || {};
  const frequency = Array.isArray(data?.frequency) ? data.frequency : [];
  const oneTime = data?.oneTime || { amount: 0, count: 0 };
  const recurring = data?.recurring || { amount: 0, count: 0 };
  const frequencyTotalAmount = frequency.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const frequencyRows = frequency.map((row) => ({
    key: row.key,
    label: row.label,
    sub: `${Number(row.activeCount || 0).toLocaleString()} active · ${Number(row.count || 0).toLocaleString()} plans`,
    amount: row.amount,
    percent: frequencyTotalAmount > 0
      ? Math.round((Number(row.amount || 0) / frequencyTotalAmount) * 1000) / 10
      : 0,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Recurring Plans</CardTitle>
        <CardDescription>Active plans, monthly recurring revenue and plan types.</CardDescription>
      </CardHeader>

      <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4">
        <StatTile
          label="Active Plans"
          value={Number(data?.currentActive || 0).toLocaleString()}
          sub="Running schedules"
        />
        <StatTile
          label="MRR"
          value={money(data?.mrr)}
          sub={`${Number(data?.mrrPayments || 0).toLocaleString()} payments due`}
        />
        <StatTile
          label="Plans in Period"
          value={Number(data?.plansInRange || 0).toLocaleString()}
          sub={`${Number(data?.openEnded || 0).toLocaleString()} open-ended`}
        />
        <StatTile
          label="One-time vs Recurring"
          value={money(oneTime.amount)}
          sub={`${money(recurring.amount)} recurring`}
        />
      </div>

      <div className="grid grid-cols-1 gap-2 p-2 lg:grid-cols-2">
        <div className="rounded-lg bg-muted/40 p-5">
          <div className="text-sm font-medium text-foreground">Plan status in period</div>
          <div className="mt-3 space-y-2">
            {STATUSES.map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold tabular-nums text-foreground">
                  {Number(statusCounts[key] || 0).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 text-xs text-muted-foreground">
            {Number(oneTime.count || 0).toLocaleString()} one-time donations ·{" "}
            {Number(recurring.count || 0).toLocaleString()} recurring plans
          </div>
        </div>

        <div className="min-w-0">
          <div className="px-5 pt-5 text-sm font-medium text-foreground">Plan type / frequency</div>
          <CardContent className="p-0">
            <ShareList
              rows={frequencyRows}
              loading={false}
              currency={currency}
              emptyText="No recurring plans in this period."
            />
          </CardContent>
        </div>
      </div>
    </Card>
  );
};

export default RecurringPlansSection;
