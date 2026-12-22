"use client";

import { useState } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const TABS = [
  { key: "lastTouch", label: "Last touch" },
  { key: "firstTouch", label: "First touch" },
];

const SourceSection = ({ data, loading, currency = "USD" }) => {
  const [tab, setTab] = useState("lastTouch");
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const items = Array.isArray(data?.items) ? data.items : [];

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
  const totalCommitted = rows.reduce((sum, row) => sum + Number(row.committed || 0), 0);

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 px-5 py-4">
        <div className="space-y-1">
          <CardTitle>Source</CardTitle>
          <CardDescription>
            First touch is the first UTM this browser ever saw; last touch is the UTM on the donation itself.
          </CardDescription>
        </div>
        <div className="inline-flex rounded-lg bg-muted/30 p-0.5">
          {TABS.map((t) => (
            <Button
              key={t.key}
              type="button"
              size="sm"
              variant={tab === t.key ? "default" : "ghost"}
              onClick={() => setTab(t.key)}
              className="h-7 rounded-md px-3 text-xs"
            >
              {t.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-4 p-5">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            No attributed donations in this period.
          </div>
        ) : (
          <div className="space-y-2 p-2">
            {rows.map((row, index) => {
              const percent = totalCommitted > 0
                ? Math.round((Number(row.committed || 0) / totalCommitted) * 1000) / 10
                : 0;
              return (
                <div key={`${row.source}-${row.medium}-${row.campaign}-${index}`} className="rounded-lg bg-muted/40 px-5 py-3.5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">
                        {row.source || "Direct"}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {row.medium || "—"} · {row.campaign || "—"}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {Number(row.donations || 0).toLocaleString()} donations ·{" "}
                        {Number(row.donors || 0).toLocaleString()} donors
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-semibold tabular-nums text-foreground">
                        {money(row.committed)}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {money(row.collected)} collected
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={Math.min(100, percent)} className="flex-1" trackClassName="h-1.5" />
                    <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">
                      {percent}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SourceSection;
