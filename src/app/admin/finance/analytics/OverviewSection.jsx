"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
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

function useIsMobile(query = "(max-width: 639px)") {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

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

const trendConfig = { amount: { label: "Total Committed", color: "var(--chart-1)" } };
const zakatConfig = { amount: { label: "Zakat Raised", color: "var(--chart-2)" } };
const amountConfig = { amount: { label: "Amount", color: "var(--chart-1)" } };

function ViewDataButton({ expanded, onClick }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-expanded={expanded}
      className="h-7 px-2 text-xs text-muted-foreground max-sm:h-8"
    >
      {expanded ? "View chart" : "View data"}
    </Button>
  );
}

function ChartDataTable({ caption, columns, rows }) {
  return (
    <div className="hc-mini-scroll max-h-[280px] overflow-auto rounded-lg bg-muted/30 p-2">
      <table className="w-full min-w-[260px] border-collapse text-xs">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`border-b border-border px-2 py-1.5 font-medium text-muted-foreground ${
                  column.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-border/60 last:border-0">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-2 py-1.5 text-foreground ${
                    column.align === "right" ? "text-right tabular-nums" : "text-left"
                  }`}
                >
                  {row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const OverviewSection = ({ overview, range, currency = "USD", loading, totalRaised = 0 }) => {
  const isMobile = useIsMobile();
  const [showTrendData, setShowTrendData] = useState(false);
  const [showZakatData, setShowZakatData] = useState(false);
  const [showAmountData, setShowAmountData] = useState(false);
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
        <CardHeader className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Donation trend</CardTitle>
            <CardDescription>
              {bucket === "month" ? "Monthly" : bucket === "week" ? "Weekly" : "Daily"} committed donations
            </CardDescription>
          </div>
          <div className="flex w-full items-start justify-between gap-2 sm:w-auto sm:justify-end">
            <div className="text-left sm:text-right">
              <div className="text-xs text-muted-foreground">Committed in range</div>
              <div className="mt-0.5 text-sm font-medium tabular-nums text-foreground">
                {money(totalRaised)}
              </div>
            </div>
            {!loading && trend.length > 0 ? (
              <ViewDataButton expanded={showTrendData} onClick={() => setShowTrendData((v) => !v)} />
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5 pt-0">
          {!loading && trend.length > 0 ? (
            <p className="sr-only">
              Donation trend chart: {money(totalRaised)} committed across {pluralize(trend.length, bucket === "month" ? "month" : bucket === "week" ? "week" : "day")}.
            </p>
          ) : null}
          {loading ? (
            <Skeleton className="h-[220px] w-full rounded-xl sm:h-[300px]" />
          ) : trend.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground sm:h-[300px]">
              No donations in this period.
            </div>
          ) : showTrendData ? (
            <ChartDataTable
              caption="Donation trend data"
              columns={[
                { key: "period", label: bucket === "month" ? "Month" : bucket === "week" ? "Week" : "Date" },
                { key: "amount", label: "Amount", align: "right" },
              ]}
              rows={trend.map((row) => ({
                period: formatBucketLabel(row.bucket, bucket),
                amount: money(row.amount),
              }))}
            />
          ) : (
            <ChartContainer config={trendConfig} className="h-[220px] w-full sm:h-[300px]">
              <AreaChart
                data={trend}
                margin={isMobile ? { top: 8, right: 8, left: 0, bottom: 8 } : { top: 10, right: 10, left: 0, bottom: 10 }}
              >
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
                  interval={isMobile ? "preserveStartEnd" : undefined}
                  minTickGap={isMobile ? 16 : undefined}
                  tick={{ fontSize: isMobile ? 10 : 11 }}
                  tickFormatter={(value) => formatBucketLabel(value, bucket)}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (isMobile ? compactMoney(v, currency) : money(v))}
                  tick={isMobile ? { fontSize: 10 } : undefined}
                  width={isMobile ? 52 : undefined}
                />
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
          <CardHeader className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Zakat Raised</CardTitle>
              <CardDescription>Zakat-eligible causes only</CardDescription>
            </div>
            <div className="flex w-full items-start justify-between gap-2 sm:w-auto sm:justify-end">
              <div className="text-left text-base font-semibold tabular-nums text-foreground sm:text-right">
                {money(zakat.total)}
              </div>
              {!loading && zakat.total && Array.isArray(zakat.trend) && zakat.trend.length > 0 ? (
                <ViewDataButton expanded={showZakatData} onClick={() => setShowZakatData((v) => !v)} />
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-0">
            {!loading && zakat.total && Array.isArray(zakat.trend) && zakat.trend.length > 0 ? (
              <p className="sr-only">
                Zakat raised chart: {money(zakat.total)} from {pluralize(zakat.donations, "donation")} across {pluralize(zakat.trend.length, bucket === "month" ? "month" : bucket === "week" ? "week" : "day")}.
              </p>
            ) : null}
            {loading ? (
              <Skeleton className="h-[180px] w-full rounded-xl sm:h-[200px]" />
            ) : !zakat.total || !Array.isArray(zakat.trend) || zakat.trend.length === 0 ? (
              <div className="flex h-[180px] items-center justify-center text-sm text-muted-foreground sm:h-[200px]">
                No zakat donations in this period.
              </div>
            ) : showZakatData ? (
              <ChartDataTable
                caption="Zakat raised data"
                columns={[
                  { key: "period", label: bucket === "month" ? "Month" : bucket === "week" ? "Week" : "Date" },
                  { key: "amount", label: "Amount", align: "right" },
                ]}
                rows={zakat.trend.map((row) => ({
                  period: formatBucketLabel(row.bucket, bucket),
                  amount: money(row.amount),
                }))}
              />
            ) : (
              <ChartContainer config={zakatConfig} className="h-[180px] w-full sm:h-[200px]">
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
                    interval={isMobile ? "preserveStartEnd" : undefined}
                    minTickGap={isMobile ? 16 : undefined}
                    tick={{ fontSize: isMobile ? 10 : 11 }}
                    tickFormatter={(value) => formatBucketLabel(value, bucket)}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (isMobile ? compactMoney(v, currency) : money(v))}
                    tick={isMobile ? { fontSize: 10 } : undefined}
                    width={isMobile ? 52 : undefined}
                  />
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
          <CardHeader className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <CardTitle>Donation Amounts</CardTitle>
              <CardDescription>Paid donations grouped by amount</CardDescription>
            </div>
            <div className="flex w-full items-start justify-between gap-2 sm:w-auto sm:justify-end">
              <div className="text-xs text-muted-foreground sm:pt-1 sm:text-right sm:text-sm">
                {pluralize(amountDonations, "donation")}
              </div>
              {!loading && hasAmountBuckets ? (
                <ViewDataButton expanded={showAmountData} onClick={() => setShowAmountData((v) => !v)} />
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5 pt-0">
            {!loading && hasAmountBuckets ? (
              <p className="sr-only">
                Donation amounts chart: {pluralize(amountDonations, "donation")} across {pluralize(amountBuckets.length, "amount range")}.
              </p>
            ) : null}
            {loading ? (
              <Skeleton className="h-[180px] w-full rounded-xl sm:h-[200px]" />
            ) : !hasAmountBuckets ? (
              <div className="flex h-[180px] items-center justify-center text-sm text-muted-foreground sm:h-[200px]">
                No donations in this period.
              </div>
            ) : showAmountData ? (
              <ChartDataTable
                caption="Donation amounts data"
                columns={[
                  { key: "range", label: "Amount range" },
                  { key: "donations", label: "Donations", align: "right" },
                  { key: "amount", label: "Amount", align: "right" },
                ]}
                rows={amountBuckets.map((row) => ({
                  range: row.label,
                  donations: Number(row.count || 0).toLocaleString(),
                  amount: money(row.amount),
                }))}
              />
            ) : (
              <ChartContainer config={amountConfig} className="h-[180px] w-full sm:h-[200px]">
                <BarChart data={amountBuckets} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval={isMobile ? "preserveStartEnd" : undefined}
                    minTickGap={isMobile ? 8 : undefined}
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => (isMobile ? compactMoney(v, currency) : money(v))}
                    tick={isMobile ? { fontSize: 10 } : undefined}
                    width={isMobile ? 52 : undefined}
                  />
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
