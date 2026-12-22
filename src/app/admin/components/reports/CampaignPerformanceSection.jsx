"use client";

import { formatCurrency } from "@/utils/helpers";
import TrendChart from "./TrendChart";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function donationCountLabel(value) {
  const n = Number(value || 0);
  return `${n.toLocaleString()} ${n === 1 ? "donation" : "donations"}`;
}

function MiniList({ title, items, currency, valueKey }) {
  return (
    <Card className="gap-0 p-4">
      <div className="mb-3 text-[13px] font-semibold text-foreground">{title}</div>
      {items.length === 0 ? (
        <div className="text-[13px] text-muted-foreground">No campaigns in this period.</div>
      ) : (
        <ol className="space-y-2">
          {items.map((c, i) => (
            <li key={c.campaignId || i} className="flex items-center justify-between gap-3">
              <span className="truncate text-[13px] text-foreground">
                <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                {c.campaignName}
              </span>
              <span className="shrink-0 text-[13px] font-semibold text-foreground">
                {valueKey === "donations" ? donationCountLabel(c.donations) : formatCurrency(c.committed, currency)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

const CampaignPerformanceSection = ({ data, loading, showTrend = true }) => {
  const currency = data?.currency || "USD";
  const items = Array.isArray(data?.goalItems)
    ? data.goalItems
    : Array.isArray(data?.items)
      ? data.items.filter((c) => c.committed > 0 || c.donations > 0)
      : [];
  const counts = data?.campaigns || {};

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Campaign performance</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {Number(counts.active || 0).toLocaleString()} active · {Number(counts.ended || 0).toLocaleString()} ended
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MiniList title="Top 5 by amount raised" items={data?.topByAmount || []} currency={currency} valueKey="committed" />
        <MiniList title="Top 5 by donation volume" items={data?.topByVolume || []} currency={currency} valueKey="donations" />
      </div>

      {showTrend ? (
        <TrendChart series={data?.trend || []} bucket={data?.range?.bucket || "day"} />
      ) : null}

      <Card className="gap-0 overflow-hidden p-0">
        <div className="border-b px-5 py-4">
          <h3 className="text-[15px] font-semibold text-foreground">
            Goal vs raised{" "}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">All-time</span>
          </h3>
        </div>
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">No campaigns with a goal or donations yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table containerClassName="overflow-visible" className="min-w-[760px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Campaign</TableHead>
                  <TableHead>Raised</TableHead>
                  <TableHead>Goal</TableHead>
                  <TableHead>% of goal</TableHead>
                  <TableHead>Donations</TableHead>
                  <TableHead className="pr-5">Donors</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((c, i) => (
                  <TableRow key={c.campaignId || i}>
                    <TableCell className="px-5 py-3 align-top font-semibold">{c.campaignName}</TableCell>
                    <TableCell className="py-3 align-top">{formatCurrency(c.lifetimeCommitted ?? c.committed, currency)}</TableCell>
                    <TableCell className="py-3 align-top text-muted-foreground">
                      {c.goal > 0 ? formatCurrency(c.goal, currency) : "No target set"}
                    </TableCell>
                    <TableCell className="py-3 align-top">
                      {c.goalPercent === null || c.goalPercent === undefined ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        `${c.goalPercent}%`
                      )}
                    </TableCell>
                    <TableCell className="py-3 align-top">{Number(c.lifetimeDonations ?? c.donations ?? 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3 pr-5 align-top">{Number(c.lifetimeDonors ?? c.donors ?? 0).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </section>
  );
};

export default CampaignPerformanceSection;
