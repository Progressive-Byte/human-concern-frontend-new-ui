"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Empty, EmptyTitle } from "@/components/ui/empty";

const chartConfig = {
  amount: { label: "Committed", color: "var(--chart-1)" },
};

function formatCurrency(value) {
  const n = Number(value) || 0;
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

const TrendChart = ({ series = [], bucket = "day" }) => {
  const data = (Array.isArray(series) ? series : []).map((p) => ({
    bucket: String(p?.bucket || ""),
    amount: Number(p?.amount || 0),
    donations: Number(p?.count || 0),
  }));

  const title = bucket === "month" ? "Donation trend (monthly)" : bucket === "week" ? "Donation trend (weekly)" : "Donation trend (daily)";

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-5">
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>

      {data.length === 0 ? (
        <Empty className="h-[260px]">
          <EmptyTitle>No donations in this period</EmptyTitle>
        </Empty>
      ) : (
        <ChartContainer config={chartConfig} className="h-[260px] w-full">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
            <defs>
              <linearGradient id="reportTrend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 4" />
            <XAxis dataKey="bucket" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} tickFormatter={formatCurrency} />
            <ChartTooltip
              content={<ChartTooltipContent formatter={(value) => formatCurrency(value)} />}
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
      )}
    </Card>
  );
};

export default TrendChart;
