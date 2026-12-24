"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Empty, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];

const chartConfig = {
  value: { label: "Amount", color: "var(--chart-1)" },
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

/*
  Three figures on one chart: what the campaign asks for, what its forms ask for, and what has
  actually been paid. The forms goal is the sum of the goals set on the campaign's forms.
*/
const CampaignGoalChart = ({ data, loading }) => {
  const currency = data?.currency || "USD";
  const summary = data?.summary || {};
  const forms = Array.isArray(data?.forms) ? data.forms : [];
  const currencies = Array.isArray(data?.currencies) ? data.currencies.filter(Boolean) : [];
  const mixedCurrencies = currencies.length > 1;

  const formsGoal = mixedCurrencies
    ? null
    : forms.reduce(
        (sum, form) => sum + (Number(form?.goalAmount) > 0 ? Number(form.goalAmount) : 0),
        0,
      );

  const rows = [
    { name: "Campaign goal", value: Number(summary.goal) > 0 ? Number(summary.goal) : 0 },
    ...(formsGoal === null ? [] : [{ name: "Forms goal", value: formsGoal }]),
    { name: "Raised", value: Number(summary.collected) || 0 },
  ];
  const hasData = rows.some((row) => row.value > 0);
  const summaryLabel = rows
    .map((row) => `${row.name}: ${formatCurrency(row.value, currency)}`)
    .join(", ");

  return (
    <Card className="hc-animate-fade-up h-full gap-0 overflow-hidden p-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">Goals vs raised</CardTitle>
        <CardDescription className="text-xs">
          {mixedCurrencies
            ? "Forms use multiple currencies, so form goals are not combined here."
            : "The campaign target, the sum of its form targets, and the money received."}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 py-4">
        {loading ? (
          <Skeleton className="h-[220px] rounded-xl sm:h-[280px]" />
        ) : !hasData ? (
          <Empty className="h-[220px] sm:h-[280px]">
            <EmptyTitle>No goal or payment data yet</EmptyTitle>
          </Empty>
        ) : (
          <>
          <div role="img" aria-label={summaryLabel}>
          <ChartContainer config={chartConfig} className="h-[220px] w-full sm:h-[280px]">
            <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 8 }} barCategoryGap={32}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10 }} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => compactMoney(value, currency)} tick={{ fontSize: 10 }} width={52} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => formatCurrency(Number(value) || 0, currency)}
                  />
                }
              />
              <Bar dataKey="value" name="Amount" radius={[6, 6, 0, 0]} barSize={44}>
                {rows.map((row, index) => (
                  <Cell key={row.name} fill={COLORS[index]} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{summaryLabel}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CampaignGoalChart;
