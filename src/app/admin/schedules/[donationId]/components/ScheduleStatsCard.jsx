"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function StatTile({ label, value, hint, loading, className = "" }) {
  return (
    <div className={`rounded-lg bg-muted/40 p-4 ${className}`}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      {loading ? (
        <Skeleton className="mt-2 h-6 w-16 rounded-md" />
      ) : (
        <div className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">{value}</div>
      )}
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

const ScheduleStatsCard = ({ stats, loading = false, currency = "USD" }) => {
  const s = stats && typeof stats === "object" ? stats : {};
  const successRate = `${Math.round(Number(s?.successRate ?? 0) * 100)}%`;
  const averagePayment = formatCurrency(Number(s?.avgAmount ?? 0), currency);
  const failedPayments = Number(s?.failedPayments ?? 0);
  const missedPayments = Number(s?.missedPayments ?? 0);
  const pauseCount = Number(s?.pauseCount ?? 0);
  const skipCount = Number(s?.skipCount ?? 0);

  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Statistics</CardTitle>
        <CardDescription>{"Totals for this recurring payment."}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          <StatTile
            label="Success rate"
            value={successRate}
            hint="Completed ÷ attempted payments"
            loading={loading}
            className="col-span-2"
          />
          <StatTile label="Average payment" value={averagePayment} loading={loading} className="col-span-2" />
          <StatTile label="Failed payments" value={failedPayments} loading={loading} />
          <StatTile label="Missed payments" value={missedPayments} loading={loading} />
          <StatTile label="Pause count" value={pauseCount} loading={loading} />
          <StatTile label="Skip count" value={skipCount} loading={loading} />
        </div>
      </CardContent>
    </Card>
  );
};

export default ScheduleStatsCard;
