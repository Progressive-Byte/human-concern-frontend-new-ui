"use client";

import { ChevronLeft } from "lucide-react";
import { formatCurrency } from "@/utils/helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ScheduleStatusPill from "../../components/ScheduleStatusPill";

function formatDate(value) {
  if (!value) return "Not set";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "Not set";
  }
}

function SummaryItem({ label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="truncate font-medium text-foreground">{value}</span>
    </div>
  );
}

const ScheduleDetailHeader = ({ schedule, loading = false, onBack }) => {
  const formName = String(schedule?.formName || schedule?.campaignName || "Recurring payment");
  const openEnded = schedule?.openEnded === true;
  const status = String(schedule?.scheduleStatus || schedule?.status || "");
  const currency = String(schedule?.currency || "USD");
  const frequency = String(schedule?.frequencyLabel || "Not set");
  const nextAmount =
    schedule?.nextDonationAmount === null || schedule?.nextDonationAmount === undefined
      ? "Not set"
      : formatCurrency(Number(schedule.nextDonationAmount), currency);
  const nextDate = formatDate(schedule?.nextDueDate ?? schedule?.nextDonationDate ?? null);

  return (
    <div className="space-y-4">
      {onBack ? (
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 gap-1 px-2">
          <ChevronLeft />
          Recurring payments
        </Button>
      ) : null}

      {loading ? (
        <Card className="ring-0">
          <CardHeader>
            <Skeleton className="h-6 w-64 rounded-md" />
            <Skeleton className="h-4 w-80 rounded-md" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full max-w-xl rounded-md" />
          </CardContent>
        </Card>
      ) : (
        <Card className="ring-0">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="truncate text-xl">{formName}</CardTitle>
              <CardDescription>{openEnded ? "Open-ended recurring payment" : "Recurring payment"}</CardDescription>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {openEnded ? <Badge variant="outline">Open-ended</Badge> : null}
              {status ? <ScheduleStatusPill status={status} /> : null}
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <SummaryItem label="Frequency" value={frequency} />
              <SummaryItem label="Next payment" value={nextAmount} />
              <SummaryItem label="Next due date" value={nextDate} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ScheduleDetailHeader;
