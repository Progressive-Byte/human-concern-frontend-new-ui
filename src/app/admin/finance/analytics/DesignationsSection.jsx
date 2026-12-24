"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "./pluralize";

function FundsCard({ data, loading, currency }) {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const items = Array.isArray(data?.items) ? data.items : [];

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Funds</CardTitle>
        <CardDescription>
          Total received: <span className="font-semibold text-foreground">{money(data?.total)}</span>
        </CardDescription>
      </CardHeader>
      {loading ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ) : items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          No fund donations in this period.
        </div>
      ) : (
        <CardContent className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
          {items.map((fund, index) => (
            <div key={`${fund.fundCode}-${index}`} className="rounded-lg bg-muted/40 px-5 py-3.5">
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {fund.fundCode ? (
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {fund.fundCode}
                      </span>
                    ) : null}
                    <span className="break-words text-sm font-medium text-foreground sm:truncate" title={fund.fundName}>
                      {fund.fundName}
                    </span>
                  </div>
                  <div className="mt-1 hidden text-xs text-muted-foreground sm:block">
                    {pluralize(fund.donationCount, "donation")} ·{" "}
                    {money(fund.oneTimeAmount)} one-time · {money(fund.recurringAmount)} recurring
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold tabular-nums text-foreground">
                    {money(fund.amount)}
                  </div>
                  <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    {Number(fund.percentOfTotal || 0)}%
                  </div>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:hidden">
                <span>{pluralize(fund.donationCount, "donation")}</span>
                <span aria-hidden="true">·</span>
                <span>{money(fund.oneTimeAmount)} one-time</span>
                <span aria-hidden="true">·</span>
                <span>{money(fund.recurringAmount)} recurring</span>
              </div>
              <Progress
                value={Math.min(100, Number(fund.percentOfTotal || 0))}
                className="mt-2 w-full"
                trackClassName="h-1.5"
              />
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  );
}

function DesignationsCard({ data, loading, currency }) {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const fundItems = Array.isArray(data?.items) ? data.items : [];
  const merged = new Map();
  for (const fund of fundItems) {
    for (const d of fund.designations || []) {
      const name = d.designation || "—";
      const current = merged.get(name) || { designation: name, amount: 0, donationCount: 0 };
      current.amount += Number(d.amount || 0);
      current.donationCount += Number(d.donationCount || 0);
      merged.set(name, current);
    }
  }
  const items = Array.from(merged.values()).sort((a, b) => b.amount - a.amount);
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  if (!loading && items.length === 0) return null;

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardHeader className="px-5 py-4">
        <CardTitle>Designations</CardTitle>
        <CardDescription>
          Total received: <span className="font-semibold text-foreground">{money(total)}</span>
        </CardDescription>
      </CardHeader>
      {loading ? (
        <div className="space-y-4 p-5">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ) : (
        <CardContent className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
          {items.map((d) => {
            const percent = total > 0 ? Math.round((d.amount / total) * 1000) / 10 : 0;
            return (
              <div key={d.designation} className="rounded-lg bg-muted/40 px-5 py-3.5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-medium text-foreground sm:truncate" title={d.designation}>
                      {d.designation}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {pluralize(d.donationCount, "donation")}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums text-foreground">
                      {money(d.amount)}
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {percent}%
                    </div>
                  </div>
                </div>
                <Progress
                  value={Math.min(100, percent)}
                  className="mt-2 w-full"
                  trackClassName="h-1.5"
                />
              </div>
            );
          })}
        </CardContent>
      )}
    </Card>
  );
}

function CampaignsCard({ data, loading, currency }) {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const rawGoals = Array.isArray(data?.goalItems)
    ? data.goalItems
    : Array.isArray(data?.items)
      ? data.items.filter((c) => c.committed > 0 || c.donations > 0)
      : [];
  const goals = rawGoals.filter((c) => Number(c.goal || 0) > 0);
  const counts = data?.campaigns || {};
  const topAmount = Array.isArray(data?.topByAmount) ? data.topByAmount : [];
  const topVolume = Array.isArray(data?.topByVolume) ? data.topByVolume : [];

  if (loading) {
    return (
      <Card className="gap-0 py-5 ring-0">
        <div className="space-y-3 px-5">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="gap-0 py-0 ring-0">
        <CardHeader className="px-5 py-4">
          <CardTitle>Top campaigns by amount</CardTitle>
          <CardDescription>
            {Number(counts.active || 0).toLocaleString()} active ·{" "}
            {Number(counts.ended || 0).toLocaleString()} ended
          </CardDescription>
        </CardHeader>
        <CardContent className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
          {topAmount.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-muted-foreground">
              No campaigns in this period.
            </div>
          ) : (
            topAmount.map((c, i) => (
              <div key={c.campaignId || i} className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-5 py-3">
                <div className="min-w-0 break-words text-sm text-foreground sm:truncate" title={c.campaignName}>
                  <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                  {c.campaignName}
                </div>
                <div className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                  {money(c.committed)}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0 ring-0">
        <CardHeader className="px-5 py-4">
          <CardTitle>Top campaigns by volume</CardTitle>
          <CardDescription>Most donations in the selected period</CardDescription>
        </CardHeader>
        <CardContent className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
          {topVolume.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-muted-foreground">
              No campaigns in this period.
            </div>
          ) : (
            topVolume.map((c, i) => (
              <div key={c.campaignId || i} className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-5 py-3">
                <div className="min-w-0 break-words text-sm text-foreground sm:truncate" title={c.campaignName}>
                  <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                  {c.campaignName}
                </div>
                <div className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                  {pluralize(c.donations, "donation")}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 overflow-hidden py-0 ring-0 lg:col-span-2">
        <CardHeader className="px-5 py-4">
          <CardTitle>Goal vs raised</CardTitle>
          <CardDescription>All-time progress for campaigns with a fundraising target</CardDescription>
        </CardHeader>
        {goals.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            No campaigns with a target yet.
          </div>
        ) : (
          <CardContent className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
            {goals.map((c, i) => {
              const percent = c.goalPercent === null || c.goalPercent === undefined
                ? null
                : Math.min(100, Number(c.goalPercent || 0));
              return (
                <div key={c.campaignId || i} className="rounded-lg bg-muted/40 px-5 py-3.5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="break-words text-sm font-medium text-foreground sm:truncate" title={c.campaignName}>
                        {c.campaignName}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {pluralize(c.lifetimeDonations ?? c.donations, "donation")} ·{" "}
                        {pluralize(c.lifetimeDonors ?? c.donors, "donor")}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold tabular-nums text-foreground">
                        {money(c.lifetimeCommitted ?? c.committed)}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        Goal {money(c.goal)}
                      </div>
                    </div>
                  </div>
                  {percent !== null ? (
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={percent} className="flex-1" trackClassName="h-1.5" />
                      <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
                        {c.goalPercent}%
                      </span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        )}
      </Card>
    </div>
  );
}

const DesignationsSection = ({ designations, campaigns, loading, currency = "USD" }) => (
  <div className="space-y-4">
    <FundsCard data={designations} loading={loading} currency={currency} />
    <DesignationsCard data={designations} loading={loading} currency={currency} />
    <CampaignsCard data={campaigns} loading={loading} currency={currency} />
  </div>
);

export default DesignationsSection;
