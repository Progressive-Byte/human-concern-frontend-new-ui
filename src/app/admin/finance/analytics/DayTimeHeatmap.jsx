"use client";

import { Fragment } from "react";
import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pluralize } from "./pluralize";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HEAT_COLOR = "var(--admin-primary, #dc2626)";

const DayTimeHeatmap = ({ data, loading, currency = "USD" }) => {
  const items = Array.isArray(data?.items) ? data.items : [];
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const maxAmount = Math.max(1, ...items.map((row) => Number(row.amount || 0)));
  const byCell = new Map(items.map((row) => [`${row.day}-${row.hour}`, row]));

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      {!loading && items.length ? (
        <div className="flex items-center justify-end gap-2 px-5 pt-4 text-xs text-muted-foreground">
          Low
          <span
            className="h-2.5 w-14 rounded-full"
            style={{
              backgroundImage: `linear-gradient(to right, var(--muted), ${HEAT_COLOR})`,
            }}
          />
          High
        </div>
      ) : null}
      <CardContent className="p-0">
        {loading ? (
          <div className="p-5">
            <Skeleton className="h-[260px] w-full rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            No donations in this period.
          </div>
        ) : (
          <div className="hc-mini-scroll overflow-x-auto p-5">
            <TooltipProvider delay={100}>
              <div className="min-w-[560px] md:min-w-0">
                <div className="grid grid-cols-[40px_repeat(24,minmax(0,1fr))] gap-1">
                  <span />
                  {HOURS.map((hour) => (
                    <span key={hour} className="text-center text-xs text-muted-foreground">
                      {hour}
                    </span>
                  ))}
                  {DAYS.map((day) => (
                    <Fragment key={day}>
                      <span className="flex items-center text-xs font-medium text-muted-foreground">
                        {day}
                      </span>
                      {HOURS.map((hour) => {
                        const cell = byCell.get(`${day}-${hour}`);
                        const amount = Number(cell?.amount || 0);
                        const count = Number(cell?.count || 0);
                        const pct = amount > 0 ? Math.round(14 + (amount / maxAmount) * 76) : 0;
                        const time = `${String(hour).padStart(2, "0")}:00`;
                        return (
                          <Tooltip key={`${day}-${hour}`}>
                            <TooltipTrigger
                              render={
                                <button
                                  type="button"
                                  aria-label={
                                    amount > 0
                                      ? `${day} ${time}, ${money(amount)}, ${pluralize(count, "donation")}`
                                      : `${day} ${time}, no donations`
                                  }
                                  className="h-6 w-full rounded bg-muted p-0 transition-transform duration-150 hover:scale-110 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                                  style={
                                    amount > 0
                                      ? {
                                          backgroundColor: `color-mix(in oklab, ${HEAT_COLOR} ${pct}%, var(--muted))`,
                                        }
                                      : undefined
                                  }
                                />
                              }
                            />
                            <TooltipContent side="top" sideOffset={6}>
                              <div className="space-y-0.5">
                                <div className="font-medium">
                                  {day} · {time}
                                </div>
                                <div className="text-background/80">
                                  {amount > 0
                                    ? `${money(amount)} · ${pluralize(count, "donation")}`
                                    : "No donations"}
                                </div>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}
                    </Fragment>
                  ))}
                </div>
              </div>
            </TooltipProvider>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DayTimeHeatmap;
