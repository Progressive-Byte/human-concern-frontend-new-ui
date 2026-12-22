"use client";

import { Fragment } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const DayTimeHeatmap = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const maxAmount = Math.max(1, ...items.map((row) => Number(row.amount || 0)));
  const byCell = new Map(items.map((row) => [`${row.day}-${row.hour}`, row]));

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="flex flex-row items-start justify-between gap-4 px-5 py-4">
        <div className="space-y-1">
          <CardTitle>Day and Time</CardTitle>
          <CardDescription>
            Paid donations by day and hour (UTC). Darker cell means more amount raised.
          </CardDescription>
        </div>
        {!loading && items.length ? (
          <div className="flex shrink-0 items-center gap-2 pt-1 text-[11px] text-muted-foreground">
            Low
            <span className="h-2.5 w-14 rounded-full bg-gradient-to-r from-muted to-primary" />
            High
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="border-t p-0">
        {loading ? (
          <div className="p-5">
            <Skeleton className="h-[260px] w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            No donations in this period.
          </div>
        ) : (
          <div className="overflow-x-auto p-5">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[44px_repeat(24,minmax(18px,1fr))] gap-1">
                <span />
                {HOURS.map((hour) => (
                  <span key={hour} className="text-center text-[10px] text-muted-foreground">
                    {hour}
                  </span>
                ))}
                {DAYS.map((day) => (
                  <Fragment key={day}>
                    <span className="flex items-center text-[11px] font-medium text-muted-foreground">
                      {day}
                    </span>
                    {HOURS.map((hour) => {
                      const cell = byCell.get(`${day}-${hour}`);
                      const amount = Number(cell?.amount || 0);
                      const count = Number(cell?.count || 0);
                      const pct = amount > 0 ? Math.round(14 + (amount / maxAmount) * 76) : 0;
                      return (
                        <div
                          key={`${day}-${hour}`}
                          title={
                            cell
                              ? `${day} ${hour}:00 — ${money(amount)} (${count} donations)`
                              : `${day} ${hour}:00 — No donations`
                          }
                          className="h-6 rounded border border-border/40"
                          style={{
                            backgroundColor:
                              amount > 0
                                ? `color-mix(in oklab, var(--primary) ${pct}%, transparent)`
                                : "transparent",
                          }}
                        />
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DayTimeHeatmap;
