"use client";

import { useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const TABS = [
  { key: "lastTouch", label: "Last touch" },
  { key: "firstTouch", label: "First touch" },
];

const AttributionSection = ({
  data,
  loading,
  title = "Acquisition & attribution",
  description = "First touch is the first UTM this browser ever saw; last touch is the UTM on the donation itself.",
}) => {
  const currency = data?.currency || "USD";
  const items = Array.isArray(data?.items) ? data.items : [];
  const [tab, setTab] = useState("lastTouch");

  // Roll the per-(first,last) rows up into the selected touch's source/medium/campaign.
  const grouped = new Map();
  for (const row of items) {
    const touch = row[tab] || {};
    const key = `${touch.source || "Direct"}||${touch.medium || ""}||${touch.campaign || ""}`;
    if (!grouped.has(key)) {
      grouped.set(key, { ...touch, donations: 0, donors: 0, committed: 0, collected: 0 });
    }
    const g = grouped.get(key);
    g.donations += row.donations || 0;
    g.donors += row.donors || 0;
    g.committed += row.committed || 0;
    g.collected += row.collected || 0;
  }
  const rows = Array.from(grouped.values()).sort((a, b) => b.committed - a.committed);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {description}
          </p>
        </div>

        <div className="inline-flex rounded-xl border bg-card p-1">
          {TABS.map((t) => (
            <Button
              key={t.key}
              type="button"
              size="sm"
              variant={tab === t.key ? "default" : "ghost"}
              onClick={() => setTab(t.key)}
              className="rounded-lg px-3.5 text-xs font-semibold"
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
        {loading ? (
          <div className="space-y-3 px-5 py-4">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">No attributed donations in this period.</div>
        ) : (
          <div className="hc-table-scroll">
            <Table containerClassName="overflow-visible" className="min-w-[760px]">
              <TableHeader>
                <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                  <TableHead className="px-5">Source</TableHead>
                  <TableHead>Medium</TableHead>
                  <TableHead>Campaign</TableHead>
                  <TableHead>Donations</TableHead>
                  <TableHead>Committed</TableHead>
                  <TableHead className="pr-5">Collected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={`${r.source}-${r.medium}-${r.campaign}-${i}`}>
                    <TableCell className="px-5 py-3 align-top font-semibold">{r.source || "Direct"}</TableCell>
                    <TableCell className="py-3 align-top text-muted-foreground">{r.medium || "—"}</TableCell>
                    <TableCell className="py-3 align-top text-muted-foreground">{r.campaign || "—"}</TableCell>
                    <TableCell className="py-3 align-top">{Number(r.donations || 0).toLocaleString()}</TableCell>
                    <TableCell className="py-3 align-top font-semibold">{formatCurrency(r.committed, currency)}</TableCell>
                    <TableCell className="py-3 pr-5 align-top text-muted-foreground">{formatCurrency(r.collected, currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="px-5 py-3" colSpan={3}>
                    Total
                  </TableCell>
                  <TableCell className="py-3">{rows.reduce((s, r) => s + r.donations, 0).toLocaleString()}</TableCell>
                  <TableCell className="py-3">{formatCurrency(rows.reduce((s, r) => s + r.committed, 0), currency)}</TableCell>
                  <TableCell className="py-3 pr-5">{formatCurrency(rows.reduce((s, r) => s + r.collected, 0), currency)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        )}
      </Card>
    </section>
  );
};

export default AttributionSection;
