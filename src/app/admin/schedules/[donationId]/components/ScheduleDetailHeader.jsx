"use client";

import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ScheduleStatusPill from "../../components/ScheduleStatusPill";

const ScheduleDetailHeader = ({ schedule, donationId, loading = false, onBack }) => {
  const formName = String(schedule?.formName || schedule?.campaignName || "—");
  const status = String(schedule?.scheduleStatus || schedule?.status || "");

  if (loading) {
    return (
      <Card className="hc-animate-fade-up">
        <CardContent className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <Skeleton className="h-7 w-64 rounded-md" />
            <Skeleton className="mt-2 h-4 w-80 rounded-md" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hc-animate-fade-up">
      <CardContent className="flex flex-col gap-3">
        {onBack ? (
          <div>
            <Button variant="outline" onClick={onBack} className="shrink-0 gap-1">
              <ChevronLeft />
              Back
            </Button>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-semibold tracking-tight text-foreground">{formName}</h2>
            <div className="mt-1 text-sm text-muted-foreground">{donationId ? `Recurring ID: ${donationId}` : ""}</div>
          </div>

          <div className="flex items-center gap-2">
            {status ? <ScheduleStatusPill status={status} /> : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
export default ScheduleDetailHeader;
