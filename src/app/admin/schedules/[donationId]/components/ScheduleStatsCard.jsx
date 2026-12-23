"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function StatTile({ label, value, loading, className = "" }) {
  return (
    <div className={`rounded-lg bg-muted/40 p-4 ${className}`}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      {loading ? (
        <Skeleton className="mt-2 h-6 w-16 rounded-md" />
      ) : (
        <div className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">{value}</div>
      )}
    </div>
  );
}

const ScheduleStatsCard = ({ stats, loading = false }) => {
  const s = stats && typeof stats === "object" ? stats : {};
  const successRate = `${Number(s?.successRate ?? 0)}%`;
  const failedPayments = Number(s?.failedPayments ?? 0);
  const missedPayments = Number(s?.missedPayments ?? 0);
  const pauseCount = Number(s?.pauseCount ?? 0);
  const skipCount = Number(s?.skipCount ?? 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Statistics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Success Rate" value={successRate} loading={loading} className="col-span-2" />
          <StatTile label="Failed Payments" value={failedPayments} loading={loading} />
          <StatTile label="Missed Payments" value={missedPayments} loading={loading} />
          <StatTile label="Pause Count" value={pauseCount} loading={loading} />
          <StatTile label="Skip Count" value={skipCount} loading={loading} />
        </div>
      </CardContent>
    </Card>
  );
};

export default ScheduleStatsCard;
