"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const chartConfig = {
  amount: { label: "Amount", color: "var(--chart-1)" },
};

function compactMoney(value, currency) {
  const amount = Number(value) || 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `$${Math.round(amount).toLocaleString()}`;
  }
}

const TrendChart = ({ series = [], bucket = "day", loading = false, title = "", currency = "USD", flat = false }) => {
  const data = (Array.isArray(series) ? series : []).map((p) => ({
    bucket: String(p?.bucket || ""),
    amount: Number(p?.amount || 0),
    donations: Number(p?.count || 0),
  }));

  const resolvedTitle = title || (bucket === "month" ? "Donation trend (monthly)" : bucket === "week" ? "Donation trend (weekly)" : "Donation trend (daily)");
  const money = (value) => formatCurrency(Number(value) || 0, currency);
  const total = data.reduce((sum, point) => sum + point.amount, 0);
  const summaryLabel = `${resolvedTitle}: ${data.length} points, total ${money(total)}`;

  return (
    <Card className={`h-full gap-0 overflow-hidden p-0 ${flat ? "ring-0" : ""}`}>
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">{resolvedTitle}</CardTitle>
      </CardHeader>
      {flat ? null : <div className="border-t" />}

      <CardContent className="px-5 py-4">
        {loading ? (
          <Skeleton className="h-[220px] w-full rounded-xl sm:h-[280px]" />
        ) : data.length === 0 ? (
          <Empty className="h-[220px] sm:h-[280px]">
            <EmptyTitle>No donations in this period</EmptyTitle>
          </Empty>
        ) : (
          <>
          <div role="img" aria-label={summaryLabel}>
          <ChartContainer config={chartConfig} className="h-[220px] w-full sm:h-[280px]">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <defs>
                <linearGradient id="reportTrend" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis
                dataKey="bucket"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                minTickGap={16}
                tick={{ fontSize: 10 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => compactMoney(value, currency)}
                tick={{ fontSize: 10 }}
                width={52}
              />
              <ChartTooltip
                content={<ChartTooltipContent formatter={(value) => money(value)} />}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill="url(#reportTrend)"
              />
            </AreaChart>
          </ChartContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Total in period: {money(total)}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TrendChart;
