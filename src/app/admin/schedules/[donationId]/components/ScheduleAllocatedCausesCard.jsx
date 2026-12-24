"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const ScheduleAllocatedCausesCard = ({ allocatedCauses, loading = false, currency = "USD" }) => {
  const causes = Array.isArray(allocatedCauses?.causes)
    ? allocatedCauses.causes
    : Array.isArray(allocatedCauses?.items)
      ? allocatedCauses.items
      : [];

  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Allocated causes</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        ) : causes.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No causes allocated to this recurring payment.</EmptyDescription>
          </Empty>
        ) : (
          <TooltipProvider delay={100}>
            <div className="space-y-2">
              {causes.map((c, idx) => {
                const name = String(c?.name || c?.label || "Unnamed cause");
                const type = c?.causeType ? String(c.causeType) : "";
                const amount = Number(c?.allocationAmount || 0);
                return (
                  <div
                    key={`${idx}-${name}`}
                    className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <div
                              tabIndex={0}
                              className="truncate text-sm font-medium text-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            >
                              {name}
                            </div>
                          }
                        />
                        <TooltipContent>{name}</TooltipContent>
                      </Tooltip>
                      {type ? <div className="mt-0.5 text-xs text-muted-foreground">{type}</div> : null}
                    </div>
                    <div className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                      {formatCurrency(amount, currency)}
                    </div>
                  </div>
                );
              })}
            </div>
          </TooltipProvider>
        )}
      </CardContent>
    </Card>
  );
};

export default ScheduleAllocatedCausesCard;
