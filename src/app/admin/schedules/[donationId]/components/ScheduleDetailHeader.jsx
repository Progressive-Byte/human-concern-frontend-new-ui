"use client";

import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ScheduleStatusPill from "../../components/ScheduleStatusPill";

const ScheduleDetailHeader = ({ schedule, donationId, loading = false, onBack }) => {
  const formName = String(schedule?.formName || schedule?.campaignName || "Recurring payment");
  const status = String(schedule?.scheduleStatus || schedule?.status || "");

  return (
    <div className="space-y-4">
      {onBack ? (
        <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 gap-1 px-2">
          <ChevronLeft />
          Recurring payments
        </Button>
      ) : null}

      {loading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-64 rounded-md" />
            <Skeleton className="h-4 w-80 rounded-md" />
          </CardHeader>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="truncate text-xl">{formName}</CardTitle>
              <CardDescription>
                {donationId ? `Recurring ID: ${donationId}` : "Recurring payment details"}
              </CardDescription>
            </div>
            <div className="shrink-0">
              {status ? <ScheduleStatusPill status={status} /> : null}
            </div>
          </CardHeader>
        </Card>
      )}
    </div>
  );
};

export default ScheduleDetailHeader;
