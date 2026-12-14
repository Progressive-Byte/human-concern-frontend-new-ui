"use client";

import { CalendarDays, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import ActionButtons from "./ActionButtons";
import { formatCurrency } from "@/utils/helpers";

const frequencyLabel = { Weekly: "per week", Monthly: "per month", Daily: "per day" };

const STATUS_TONES = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  paused: "border-amber-200 bg-amber-50 text-amber-700",
  cancelled: "border-red-200 bg-red-50 text-red-700",
  completed: "bg-muted text-muted-foreground",
};

const ScheduleCard = ({
  s,
  isActive,
  isPaused,
  isCancelled,
  isCompleted,
  onPauseResume,
  onCancel,
  canModifySchedule = true,
}) => {
  const statusKey = String(s.statusKey || "").toLowerCase();
  const tone = STATUS_TONES[statusKey] || "bg-muted text-muted-foreground";
  const dotClass = isActive
    ? "bg-emerald-600 animate-pulse"
    : isPaused
      ? "bg-amber-600"
      : isCancelled
        ? "bg-red-600"
        : "bg-muted-foreground";

  return (
    <Card className="gap-0 p-4 transition-shadow hover:shadow-sm md:p-5">
      <div className="flex items-start gap-3 md:gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground md:size-11">
          <CalendarDays className="size-5" />
        </span>

        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-semibold leading-snug text-foreground md:text-base">
                {s.title}
              </h3>
              <Badge variant="outline" className={`gap-1.5 ${tone}`}>
                <span className={`size-1.5 rounded-full ${dotClass}`} />
                {s.status}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {s.frequency}&nbsp;•&nbsp;{s.cause}&nbsp;•&nbsp;Started {s.started}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <div className="text-right">
              <p className="text-xl font-semibold leading-none text-foreground md:text-2xl">
                {formatCurrency(s.amount, s.currency)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {frequencyLabel[s.frequency] ?? s.frequency}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <ActionButtons
                isActive={isActive}
                isPaused={isPaused}
                isCancelled={isCancelled}
                isCompleted={isCompleted}
                slug={s.slug}
                canModifySchedule={canModifySchedule}
                onPauseResume={onPauseResume}
                onCancel={onCancel}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5" />
          Next donation:&nbsp;
          <span className="font-semibold text-foreground">{s.next}</span>
        </span>
        <span>
          Total donated:&nbsp;
          <span className="font-semibold text-foreground">
            {formatCurrency(s.totalDonated, s.currency)}
          </span>
        </span>
      </div>
    </Card>
  );
};

export default ScheduleCard;
