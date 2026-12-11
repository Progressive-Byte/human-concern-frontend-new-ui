"use client";

import { ChartColumn } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function StatBox({ label, value, dark = false }) {
  return (
    <div className={`rounded-lg p-4 ${dark ? "bg-foreground text-background" : "bg-muted/50 text-foreground"}`}>
      <div className={`text-xs font-medium ${dark ? "text-background/60" : "text-muted-foreground"}`}>{label}</div>
      <div className="mt-2 text-lg font-semibold">{value}</div>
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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <ChartColumn className="size-4 text-muted-foreground" />
          Statistics
        </CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-4">
        <div className="grid grid-cols-2 gap-3">
          <StatBox label="Success Rate" value={loading ? "—" : successRate} dark />
          <StatBox label="Failed Payments" value={loading ? "—" : String(failedPayments)} />
          <StatBox label="Missed Payments" value={loading ? "—" : String(missedPayments)} />
          <StatBox label="Pause Count" value={loading ? "—" : String(pauseCount)} />
          <StatBox label="Skip Count" value={loading ? "—" : String(skipCount)} />
        </div>
      </CardContent>
    </Card>
  );
};

export default ScheduleStatsCard;
