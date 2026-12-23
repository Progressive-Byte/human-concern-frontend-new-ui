"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "./pluralize";


function formatBucketLabel(value, bucket) {
  if (!value) return "";
  if (bucket === "month") {
    const d = new Date(`${value}-01`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    }
    return String(value);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const trendConfig = { amount: { label: "Total Raised", color: "var(--chart-1)" } };
const zakatConfig = { amount: { label: "Zakat Raised", color: "var(--chart-2)" } };
const amountConfig = { amount: { label: "Amount", color: "var(--chart-1)" } };

const OverviewSection = ({ overview, range, currency = "USD", loading, totalRaised = 0 }) => {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const trend = overview?.trend || [];
  const zakat = overview?.zakat || { total: 0, donations: 0, trend: [] };
  const amountBuckets = overview?.amountBuckets || [];
  const amountDonations = amountBuckets.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const hasAmountBuckets = amountDonations > 0;
  const bucket = range?.bucket || "day";

  return (
    <div className="space-y-4">
      <Card className="gap-0 overflow-hidden py-0 ring-0">
        <CardHeader className="flex flex-row items-start justify-between gap-4 px-5 py-4">
          <div className="space-y-1">
            <CardTitle>Donation trend</CardTitle>
            <CardDescription>
              {bucket === "month" ? "Monthly" : bucket === "week" ? "Weekly" : "Daily"} committed donations
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Committed in range</div>
            <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
              {money(totalRaised)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5 pt-0">
          {loading ? (
            <Skeleton className="h-[300px] w-full rounded-xl" />
          ) : trend.length === 0 ? (
            <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
              No donations in this period.
            </div>
          ) : (
            <ChartContainer config={trendConfig} className="h-[300px] w-full">
              <AreaChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <defs>
                  <linearGradient id="analyticsTotalRaised" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis
                  dataKey="bucket"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(value) => formatBucketLabel(value, bucket)}
                />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => money(v)} />
                <ChartTooltip
                  content={<ChartTooltipContent formatter={(value) => money(value)} />}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#analyticsTotalRaised)"
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="gap-0 overflow-hidden py-0 ring-0">
          <CardHeader className="flex flex-row items-start justify-between gap-3 px-5 py-4">
            <div className="space-y-1">
              <CardTitle>Zakat Raised</CardTitle>
              <CardDescription>Zakat-eligible causes only</CardDescription>
            </div>
            <div className="text-right text-base font-semibold tabular-nums text-foreground">
              {money(zakat.total)}
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-0">
            {loading ? (
              <Skeleton className="h-[200px] w-full rounded-xl" />
            ) : !zakat.total || !Array.isArray(zakat.trend) || zakat.trend.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                No zakat donations in this period.
              </div>
            ) : (
              <ChartContainer config={zakatConfig} className="h-[200px] w-full">
                <AreaChart data={zakat.trend} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="analyticsZakat" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="bucket"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => formatBucketLabel(value, bucket)}
                  />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => money(v)} />
                  <ChartTooltip
                    content={<ChartTooltipContent formatter={(value) => money(value)} />}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    fill="url(#analyticsZakat)"
                  />
                </AreaChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden py-0 ring-0">
          <CardHeader className="flex flex-row items-start justify-between gap-3 px-5 py-4">
            <div className="space-y-1">
              <CardTitle>Donation Amounts</CardTitle>
              <CardDescription>Paid donations grouped by amount</CardDescription>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              {pluralize(amountDonations, "donation")}
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-0">
            {loading ? (
              <Skeleton className="h-[200px] w-full rounded-xl" />
            ) : !hasAmountBuckets ? (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                No donations in this period.
              </div>
            ) : (
              <ChartContainer config={amountConfig} className="h-[200px] w-full">
                <BarChart data={amountBuckets} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => money(v)} />
                  <ChartTooltip
                    content={<ChartTooltipContent formatter={(value) => money(value)} />}
                  />
                  <Bar dataKey="amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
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
