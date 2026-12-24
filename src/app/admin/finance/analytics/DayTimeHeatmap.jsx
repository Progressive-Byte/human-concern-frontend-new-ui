"use client";

import { Fragment, useRef, useState } from "react";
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
  const [focused, setFocused] = useState({ day: 0, hour: 0 });
  const cellRefs = useRef(new Map());
  const items = Array.isArray(data?.items) ? data.items : [];
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const maxAmount = Math.max(1, ...items.map((row) => Number(row.amount || 0)));
  const byCell = new Map(items.map((row) => [`${row.day}-${row.hour}`, row]));

  function focusCell(dayIndex, hourIndex) {
    const nextDay = (dayIndex + DAYS.length) % DAYS.length;
    const nextHour = (hourIndex + HOURS.length) % HOURS.length;
    setFocused({ day: nextDay, hour: nextHour });
    requestAnimationFrame(() => {
      cellRefs.current.get(`${nextDay}-${nextHour}`)?.focus();
    });
  }

  function handleCellKeyDown(event, dayIndex, hour) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusCell(dayIndex, hour + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusCell(dayIndex, hour - 1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      focusCell(dayIndex + 1, hour);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusCell(dayIndex - 1, hour);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusCell(dayIndex, 0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusCell(dayIndex, HOURS.length - 1);
    }
  }

  return (
    <Card className="gap-0 overflow-hidden py-0 ring-0">
      {!loading && items.length ? (
        <div className="flex items-center justify-end gap-2 px-3 pt-3 text-xs text-muted-foreground sm:px-5 sm:pt-4">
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
          <div className="hc-mini-scroll overflow-x-auto p-2 sm:p-5">
            <TooltipProvider delay={100}>
              <p className="sr-only">Use arrow keys to move between heatmap cells.</p>
              <div className="min-w-[680px] md:min-w-0">
                <div className="grid grid-cols-[40px_repeat(24,minmax(0,1fr))] gap-1">
                  <span className="sticky left-0 z-10 bg-card" />
                  {HOURS.map((hour) => (
                    <span key={hour} className="text-center text-xs text-muted-foreground">
                      {hour}
                    </span>
                  ))}
                  {DAYS.map((day, dayIndex) => (
                    <Fragment key={day}>
                      <span className="sticky left-0 z-10 flex items-center bg-card pr-1 text-xs font-medium text-muted-foreground">
                        {day}
                      </span>
                      {HOURS.map((hour) => {
                        const cell = byCell.get(`${day}-${hour}`);
                        const amount = Number(cell?.amount || 0);
                        const count = Number(cell?.count || 0);
                        const pct = amount > 0 ? Math.round(14 + (amount / maxAmount) * 76) : 0;
                        const time = `${String(hour).padStart(2, "0")}:00`;
                        const cellKey = `${dayIndex}-${hour}`;
                        const isFocused = focused.day === dayIndex && focused.hour === hour;
                        return (
                          <Tooltip key={`${day}-${hour}`}>
                            <TooltipTrigger
                              render={
                                <button
                                  type="button"
                                  ref={(el) => {
                                    if (el) cellRefs.current.set(cellKey, el);
                                    else cellRefs.current.delete(cellKey);
                                  }}
                                  tabIndex={isFocused ? 0 : -1}
                                  onFocus={() => setFocused({ day: dayIndex, hour })}
                                  onKeyDown={(event) => handleCellKeyDown(event, dayIndex, hour)}
                                  aria-label={
                                    amount > 0
                                      ? `${day} ${time}, ${money(amount)}, ${pluralize(count, "donation")}`
                                      : `${day} ${time}, no donations`
                                  }
                                  className="h-7 w-full rounded bg-muted p-0 transition-transform duration-150 hover:scale-110 focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 sm:h-6"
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
