"use client";

import { Heart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const ScheduleAllocatedCausesCard = ({ allocatedCauses, loading = false }) => {
  const causes = Array.isArray(allocatedCauses?.causes) ? allocatedCauses.causes : Array.isArray(allocatedCauses?.items) ? allocatedCauses.items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Heart className="size-4 text-muted-foreground" />
          Allocated Causes
        </CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-2">
        {loading ? (
          <div className="space-y-2 py-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : causes.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No causes.</EmptyDescription>
          </Empty>
        ) : (
          <div className="divide-y">
            {causes.map((c, idx) => {
              const name = String(c?.name || c?.label || "—");
              const type = c?.causeType ? String(c.causeType) : "";
              return (
                <div key={`${idx}-${name}`} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">{name}</div>
                    {type ? <div className="mt-1 text-xs text-muted-foreground">{type}</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ScheduleAllocatedCausesCard;
