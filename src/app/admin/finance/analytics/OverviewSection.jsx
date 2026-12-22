"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import TrendChart from "../../components/reports/TrendChart";

const zakatConfig = { amount: { label: "Zakat Raised", color: "var(--chart-1)" } };
const amountConfig = { amount: { label: "Donation Amount", color: "var(--chart-2)" } };

const OverviewSection = ({ overview, range, currency = "USD", loading }) => {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const trend = overview?.trend || [];
  const zakat = overview?.zakat || { total: 0, donations: 0, trend: [] };
  const amountBuckets = overview?.amountBuckets || [];
  const hasAmountBuckets = amountBuckets.some((row) => Number(row.count || 0) > 0);

  return (
    <div className="space-y-4">
      <TrendChart
        series={trend}
        bucket={range?.bucket || "day"}
        loading={loading}
        title="Total Raised"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="gap-0 overflow-hidden p-0">
          <CardHeader className="flex flex-row items-center justify-between gap-3 px-5 py-3.5">
            <CardTitle className="text-base">Zakat Raised</CardTitle>
            <span className="text-base font-semibold text-foreground">{money(zakat.total)}</span>
          </CardHeader>
          <div className="border-t" />
          <CardContent className="px-5 py-4">
            {loading ? (
              <Skeleton className="h-[220px] w-full rounded-xl" />
            ) : !zakat.total || !Array.isArray(zakat.trend) || zakat.trend.length === 0 ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                No zakat donations in this period.
              </div>
            ) : (
              <ChartContainer config={zakatConfig} className="h-[220px] w-full">
                <AreaChart data={zakat.trend} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                  <defs>
                    <linearGradient id="analyticsZakat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="bucket" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => money(v)} />
                  <ChartTooltip
                    content={<ChartTooltipContent formatter={(value) => money(value)} />}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill="url(#analyticsZakat)"
                  />
                </AreaChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden p-0">
          <CardHeader className="px-5 py-3.5">
            <CardTitle className="text-base">Donation Amounts</CardTitle>
          </CardHeader>
          <div className="border-t" />
          <CardContent className="px-5 py-4">
            {loading ? (
              <Skeleton className="h-[220px] w-full rounded-xl" />
            ) : !hasAmountBuckets ? (
              <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
                No donations in this period.
              </div>
            ) : (
              <ChartContainer config={amountConfig} className="h-[220px] w-full">
                <BarChart data={amountBuckets} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => money(v)} />
                  <ChartTooltip
                    content={<ChartTooltipContent formatter={(value) => money(value)} />}
                  />
                  <Bar dataKey="amount" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OverviewSection;
