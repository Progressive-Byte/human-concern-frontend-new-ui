"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const ScheduleAllocatedCausesCard = ({ allocatedCauses, loading = false }) => {
  const causes = Array.isArray(allocatedCauses?.causes)
    ? allocatedCauses.causes
    : Array.isArray(allocatedCauses?.items)
      ? allocatedCauses.items
      : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Allocated Causes</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        ) : causes.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No causes.</EmptyDescription>
          </Empty>
        ) : (
          <div className="space-y-2">
            {causes.map((c, idx) => {
              const name = String(c?.name || c?.label || "Unnamed cause");
              const type = c?.causeType ? String(c.causeType) : "";
              return (
                <div key={`${idx}-${name}`} className="rounded-lg bg-muted/40 px-4 py-3">
                  <div className="truncate text-sm font-medium text-foreground">{name}</div>
                  {type ? <div className="mt-0.5 text-xs text-muted-foreground">{type}</div> : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ScheduleAllocatedCausesCard;
