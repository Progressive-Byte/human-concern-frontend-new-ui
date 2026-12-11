"use client";

import { Check, Clock, Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

function iconFor(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("succeeded") || t.includes("processed") || t.includes("resumed")) return Check;
  if (t.includes("failed") || t.includes("refunded") || t.includes("missed") || t.includes("cancel")) return X;
  if (t.includes("scheduled") || t.includes("requires_action")) return Clock;
  return Plus;
}

const ScheduleRecentActivityCard = ({ items = [], loading = false }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Clock className="size-4 text-muted-foreground" />
          Transaction Activity
        </CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-4">
        <div className="space-y-3">
          {loading ? (
            <>
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </>
          ) : rows.length === 0 ? (
            <Empty className="border-0 py-6">
              <EmptyDescription>No activity yet.</EmptyDescription>
            </Empty>
          ) : (
            rows.slice(0, 12).map((ev, idx) => {
              const title = String(ev?.title || ev?.summary || ev?.description || ev?.message || "Activity");
              const detail = String(ev?.detail || "").trim();
              const at = ev?.at || ev?.timestamp || ev?.createdAt || null;
              const Icon = iconFor(ev?.type || "");
              return (
                <div key={`${idx}-${title}`} className="flex items-start gap-3 rounded-lg bg-muted/50 px-4 py-3">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">{title}</div>
                    {detail ? <div className="mt-0.5 truncate text-xs text-muted-foreground">{detail}</div> : null}
                    <div className="mt-1 text-xs text-muted-foreground">{formatDateTime(at)}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default ScheduleRecentActivityCard;
