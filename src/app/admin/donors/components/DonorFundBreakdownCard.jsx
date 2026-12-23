"use client";

import { useState } from "react";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function plural(count, word) {
  const n = Number(count || 0);
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-40 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const TABS = [
  { value: "funds", label: "Funds" },
  { value: "campaigns", label: "Campaigns" },
  { value: "forms", label: "Forms" },
];

function BreakdownRow({ title, subtitle, amount, currency, meta }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-foreground">{title}</div>
        {subtitle ? <div className="mt-1 truncate text-xs text-muted-foreground">{subtitle}</div> : null}
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-semibold tabular-nums text-foreground">{formatCurrency(amount, currency || "USD")}</div>
        {meta ? <div className="mt-1 text-xs text-muted-foreground">{meta}</div> : null}
      </div>
    </div>
  );
}

const DonorFundBreakdownCard = ({ breakdown, loading }) => {
  const [tab, setTab] = useState("funds");
  if (loading) return <SkeletonCard />;

  const funds = Array.isArray(breakdown?.funds) ? breakdown.funds : [];
  const campaigns = Array.isArray(breakdown?.campaigns) ? breakdown.campaigns : [];
  const forms = Array.isArray(breakdown?.forms) ? breakdown.forms : [];
  const total = Number(breakdown?.summary?.totalAmountUsd || 0);

  const rows = tab === "funds" ? funds : tab === "campaigns" ? campaigns : forms;
  const emptyText =
    tab === "funds"
      ? "No fund totals yet."
      : tab === "campaigns"
        ? "No campaign totals yet."
        : "No form totals yet.";

  return (
    <Card className="hc-animate-fade-up gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-base">Giving Breakdown</CardTitle>
        <CardAction className="text-sm font-medium text-muted-foreground">{formatCurrency(total, "USD")}</CardAction>
      </CardHeader>
      <div className="border-t" />
      <div className="px-5 pt-3">
        <AdminTabBar ariaLabel="Giving breakdown" value={tab} onChange={setTab} items={TABS} />
      </div>

      {rows.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>{emptyText}</EmptyDescription>
        </Empty>
      ) : (
        <CardContent className="px-5 py-4">
          <div className="space-y-3">
            {tab === "funds"
              ? funds.map((row, idx) => {
                  const causeNames = Array.isArray(row.labels) ? row.labels.filter(Boolean).join(", ") : "";
                  return (
                    <BreakdownRow
                      key={`${row.fundCode || "unassigned"}-${row.currency || ""}-${idx}`}
                      title={row.fundCode ? `Fund ${row.fundCode}` : "Unassigned"}
                      subtitle={causeNames || plural(row.donations || 0, "donation")}
                      amount={row.amount}
                      currency={row.currency}
                      meta={plural(row.payments || 0, "payment")}
                    />
                  );
                })
              : rows.map((row, idx) => (
                  <BreakdownRow
                    key={`${row.id || row.name || "row"}-${idx}`}
                    title={row.name || "Unassigned"}
                    subtitle={`${plural(row.donationCount || 0, "donation")} · ${plural(row.payments || 0, "payment")}`}
                    amount={row.amount}
                    currency={row.currency}
                  />
                ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default DonorFundBreakdownCard;
