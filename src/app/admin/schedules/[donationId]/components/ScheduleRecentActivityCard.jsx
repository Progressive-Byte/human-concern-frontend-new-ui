"use client";

import { Check, Clock, Plus, X } from "lucide-react";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

const ScheduleRecentActivityCard = ({
  items = [],
  loading = false,
  pagination = null,
  onPageChange,
  onPageSizeChange,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total ?? rows.length);
  const page = Number(pagination?.page ?? 1);
  const limit = Number(pagination?.limit ?? 20);
  const totalPages = Number(pagination?.totalPages ?? pagination?.pages ?? 1);

  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Transaction Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <TooltipProvider delay={100}>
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
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <div
                              tabIndex={0}
                              className="truncate text-sm font-medium text-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                            >
                              {title}
                            </div>
                          }
                        />
                        <TooltipContent>{title}</TooltipContent>
                      </Tooltip>
                      {detail ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <div
                                tabIndex={0}
                                className="mt-0.5 truncate text-xs text-muted-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                              >
                                {detail}
                              </div>
                            }
                          />
                          <TooltipContent>{detail}</TooltipContent>
                        </Tooltip>
                      ) : null}
                      {dateText ? <div className="mt-1 text-xs text-muted-foreground">{dateText}</div> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TooltipProvider>

        {total > 0 ? (
          <div className="mt-4">
            <AdminTablePagination
              page={page}
              totalPages={totalPages}
              onPrev={() => onPageChange?.(Math.max(1, page - 1))}
              onNext={() => onPageChange?.(Math.min(totalPages, page + 1))}
              onPageChange={(next) => onPageChange?.(next)}
              onPageSizeChange={(next) => onPageSizeChange?.(Number(next || 20))}
              pageSize={limit}
              disabled={loading}
              summary={<PaginationSummary page={page} limit={limit} total={total} label="activity events" />}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
};

export default ScheduleRecentActivityCard;
