"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_ORDER = [
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "unknown", label: "Unknown" },
];

const RecurringPlansSection = ({ data, loading, currency = "USD" }) => {
  const money = (value) => formatCurrency(Number(value || 0), currency);
  const statusCounts = data?.statusCounts || {};
  const frequency = Array.isArray(data?.frequency) ? data.frequency : [];
  const oneTime = data?.oneTime || { amount: 0, count: 0 };
  const recurring = data?.recurring || { amount: 0, count: 0 };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="gap-0 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Active Plans</div>
          <div className="mt-2 text-xl font-semibold text-foreground">
            {Number(data?.currentActive || 0).toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">Running schedules</div>
        </Card>
        <Card className="gap-0 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">MRR</div>
          <div className="mt-2 text-xl font-semibold text-foreground">{money(data?.mrr)}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {Number(data?.mrrPayments || 0).toLocaleString()} payments due
          </div>
        </Card>
        <Card className="gap-0 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Plans in Period</div>
          <div className="mt-2 text-xl font-semibold text-foreground">
            {Number(data?.plansInRange || 0).toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {Number(data?.openEnded || 0).toLocaleString()} open-ended
          </div>
        </Card>
        <Card className="gap-0 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">One-time vs Recurring</div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-base font-semibold text-foreground">{money(oneTime.amount)}</span>
            <span className="text-xs text-muted-foreground">one-time</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {money(recurring.amount)} recurring · {Number(recurring.count || 0).toLocaleString()} plans
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="gap-0 p-5">
          <div className="text-sm font-semibold text-foreground">Plan status in period</div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STATUS_ORDER.map(({ key, label }) => (
              <div key={key} className="rounded-lg border bg-background p-3">
                <div className="text-xs font-medium text-muted-foreground">{label}</div>
                <div className="mt-1 text-lg font-semibold text-foreground">
                  {Number(statusCounts[key] || 0).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="gap-0 overflow-hidden p-0">
          <div className="border-b px-5 py-4 text-sm font-semibold text-foreground">Plan type / frequency</div>
          {frequency.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-muted-foreground">
              No recurring plans in this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[460px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-5">Type</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead>Plans</TableHead>
                    <TableHead className="pr-5">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {frequency.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="px-5 py-2.5 font-medium">{row.label}</TableCell>
                      <TableCell className="py-2.5">{Number(row.activeCount || 0).toLocaleString()}</TableCell>
                      <TableCell className="py-2.5">{Number(row.count || 0).toLocaleString()}</TableCell>
                      <TableCell className="py-2.5 pr-5 font-semibold">{money(row.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default RecurringPlansSection;
