"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ShareList from "./ShareList";
import { pluralize } from "./pluralize";

const STATUSES = [
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "unknown", label: "Unknown" },
];

function StatTile({ label, value, sub, className = "" }) {
  return (
    <div className={`min-w-0 rounded-lg bg-muted/40 px-3 py-3 sm:px-5 sm:py-4 ${className}`.trim()}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1.5 break-words text-lg font-semibold tracking-tight text-foreground sm:text-xl">{value}</div>
      {sub ? <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div> : null}
    </div>
  );
}

const RecurringPlansSection = ({ data, loading, currency = "USD" }) => {
  if (loading) {
    return (
      <Card className="gap-0 overflow-hidden py-0 ring-0">
        <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-muted/40 px-3 py-3 sm:px-5 sm:py-4">
              <Skeleton className="h-3.5 w-16 rounded-md" />
              <Skeleton className="mt-2 h-6 w-20 rounded-md" />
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
  const recurring = data?.recurring || { amount: 0, count: 0 };
  const frequencyTotalAmount = frequency.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const frequencyRows = frequency.map((row) => ({
    key: row.key,
    label: row.label,
    sub: `${Number(row.activeCount || 0).toLocaleString()} active of ${pluralize(row.count, "plan")}`,
    amount: row.amount,
    percent: frequencyTotalAmount > 0
      ? Math.round((Number(row.amount || 0) / frequencyTotalAmount) * 1000) / 10
      : 0,
  }));

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-3">
        <StatTile
          label="Active Plans Right Now"
          value={Number(data?.currentActive || 0).toLocaleString()}
          sub="Currently running"
        />
        <StatTile
          label="Plans Active This Period"
          value={Number(data?.plansInRange || 0).toLocaleString()}
          sub={`${pluralize(data?.openEnded, "plan")} with no end date`}
        />
        <StatTile
          label="Recurring Donations"
          value={money(recurring.amount)}
          sub={pluralize(recurring.count, "recurring donation")}
          className="max-sm:col-span-2"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 p-2 lg:grid-cols-2">
        <div className="rounded-lg bg-muted/40 p-5">
          <div className="text-sm font-medium text-foreground">Plan status (selected period)</div>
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
        </div>

        <div className="min-w-0">
          <div className="px-5 pt-5 text-sm font-medium text-foreground">Plans by frequency</div>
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
