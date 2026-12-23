"use client";

import { Check, Clock, Plus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

function formatDateTime(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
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
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Transaction activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-[320px] overflow-y-auto pr-1 hc-mini-scroll">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No recent activity for this recurring payment.</EmptyDescription>
          </Empty>
        ) : (
          <div className="space-y-2">
            {rows.map((ev, idx) => {
              const title = String(ev?.title || ev?.summary || ev?.description || ev?.message || "Activity");
              const detail = String(ev?.detail || "").trim();
              const at = ev?.at || ev?.timestamp || ev?.createdAt || null;
              const dateText = formatDateTime(at);
              const Icon = iconFor(ev?.type || "");
              return (
                <div key={`${idx}-${title}`} className="flex items-start gap-3 rounded-lg bg-muted/40 px-4 py-3">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-foreground" title={title}>{title}</div>
                    {detail ? (
                      <div className="mt-0.5 truncate text-xs text-muted-foreground" title={detail}>{detail}</div>
                    ) : null}
                    {dateText ? <div className="mt-1 text-xs text-muted-foreground">{dateText}</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ScheduleRecentActivityCard;
