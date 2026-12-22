"use client";

import { Fragment } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const DayTimeHeatmap = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const maxAmount = Math.max(1, ...items.map((row) => Number(row.amount || 0)));

  if (loading) {
    return (
      <Card className="gap-0 p-5">
        <Skeleton className="h-[260px] w-full rounded-xl" />
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="gap-0 p-5">
        <div className="py-8 text-center text-sm text-muted-foreground">
          No donations in this period.
        </div>
      </Card>
    );
  }

  const byCell = new Map(items.map((row) => [`${row.day}-${row.hour}`, row]));

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="px-5 py-3.5">
        <div className="text-sm font-semibold text-foreground">Donations by day and hour</div>
        <div className="mt-1 text-xs text-muted-foreground">
          Times are UTC, same as other reports. Darker cell means more amount raised.
        </div>
      </div>
      <div className="border-t" />
      <div className="overflow-x-auto p-4">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-[44px_repeat(24,minmax(18px,1fr))] gap-1">
            <span />
            {HOURS.map((hour) => (
              <span key={hour} className="text-center text-[10px] text-muted-foreground">
                {hour === 0 ? "0" : hour}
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
                  const intensity = amount > 0 ? 0.15 + (amount / maxAmount) * 0.8 : 0;
                  return (
                    <div
                      key={`${day}-${hour}`}
                      title={cell ? `${day} ${hour}:00 — ${money(amount)} (${count})` : `${day} ${hour}:00 — No donations`}
                      className="h-6 rounded-[3px] border border-border/30"
                      style={{
                        backgroundColor:
                          amount > 0 ? `rgba(227, 34, 38, ${intensity.toFixed(2)})` : "transparent",
                      }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default DayTimeHeatmap;
