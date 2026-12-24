"use client";

import { formatCurrency } from "@/utils/helpers";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

const ShareList = ({ rows = [], loading, emptyText = "No data in this period.", currency = "USD" }) => {
  const money = (value) => formatCurrency(Number(value || 0), currency);

  if (loading) {
    return (
      <div className="space-y-4 p-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-4 w-20 rounded-md" />
            </div>
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="px-5 py-10 text-center text-sm text-muted-foreground">{emptyText}</div>
    );
  }

  return (
    <div className="hc-mini-scroll max-h-[440px] space-y-2 overflow-y-auto p-2">
      {rows.map((row) => (
        <div key={row.key} className="rounded-lg bg-muted/40 px-5 py-3.5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="break-words text-sm font-medium text-foreground sm:truncate" title={row.label}>
                {row.label}
              </div>
              {row.sub ? (
                <div className="mt-0.5 text-xs text-muted-foreground">{row.sub}</div>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold tabular-nums text-foreground">
                {money(row.amount)}
              </div>
              {row.percent !== undefined ? (
                <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {Number(row.percent || 0)}%
                </div>
              ) : null}
            </div>
          </div>
          {row.percent !== undefined ? (
            <Progress
              value={Math.min(100, Math.max(0, Number(row.percent || 0)))}
              className="mt-2 w-full"
              trackClassName="h-1.5"
            />
          ) : null}
        </div>
      ))}
    </div>
  );
};

export default ShareList;
