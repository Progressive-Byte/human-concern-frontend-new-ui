"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/utils/helpers";
import ScheduleRowActions from "./ScheduleRowActions";
import ScheduleStatusPill from "./ScheduleStatusPill";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <Skeleton className="h-6 w-56 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const SchedulesTable = ({ items = [], loading = false, pagination = null, currency = "USD", onPrevPage, onNextPage }) => {
  const router = useRouter();
  if (loading && (!Array.isArray(items) || items.length === 0)) return <SkeletonCard />;

  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Recurring Payments ({total})</h2>
      </div>

      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No recurring payments found.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1100px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Donor</TableHead>
                <TableHead>Form</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Cause</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-right">Next Donation Amount</TableHead>
                <TableHead>Next Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((d, idx) => {
                const id = String(d?.donationId || "");
                const donorLabel = String(d?.donor?.label || "—");
                const donorEmail = String(d?.donor?.email || "");
                const formName = String(d?.formName || "—");
                const cause = String(d?.primaryCauseLabel || "—");
                const freq = String(d?.frequencyLabel || "—");
                const totalAmount = Number(d?.totalDonationAmount || 0);
                const nextDonationAmount = Number(d?.nextDonationAmount || 0);
                const nextDate = d?.nextDueDate || null;
                const status = String(d?.scheduleStatus || "—");
                // Each schedule is formatted in its own currency; one CAD row must not relabel USD ones.
                const rowCurrency = String(d?.currency || currency || "USD");

                return (
                  <TableRow
                    key={id || `${idx}-${donorEmail}-${nextDate}`}
                    onDoubleClick={() => (id ? router.push(`/admin/schedules/${id}`) : null)}
                  >
                    <TableCell className="px-5 py-4">
                      <div className="min-w-0">
                        {id ? (
                          <Link
                            href={`/admin/schedules/${id}`}
                            className={buttonVariants({ variant: "link", className: "h-auto max-w-full justify-start truncate p-0 font-semibold" })}
                            title={donorLabel}
                          >
                            {donorLabel}
                          </Link>
                        ) : (
                          <div className="truncate font-semibold text-foreground">{donorLabel}</div>
                        )}
                        <div className="mt-1 truncate text-xs text-muted-foreground">{donorEmail || "—"}</div>
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <div className="truncate text-foreground">{formName}</div>
                    </TableCell>

                    <TableCell className="py-4">
                      <SourceBadge source={d?.source} />
                    </TableCell>

                    <TableCell className="py-4">
                      <Badge variant="secondary" className="max-w-[220px]">
                        <span className="truncate">{cause}</span>
                      </Badge>
                    </TableCell>

                    <TableCell className="py-4">{freq}</TableCell>
                    <TableCell className="py-4 text-right font-semibold">{formatCurrency(totalAmount, rowCurrency)}</TableCell>
                    <TableCell className="py-4 text-right font-semibold">{formatCurrency(nextDonationAmount, rowCurrency)}</TableCell>
                    <TableCell className="py-4 text-muted-foreground">{formatDate(nextDate)}</TableCell>
                    <TableCell className="py-4">
                      <ScheduleStatusPill status={status} />
                    </TableCell>
                    <TableCell className="py-4 pr-5 text-right">
                      <ScheduleRowActions donationId={id} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <AdminTablePagination
        page={page}
        totalPages={pagination?.totalPages}
        hasPrev={pagination?.hasPrev}
        hasNext={pagination?.hasNext}
        onPrev={onPrevPage}
        onNext={onNextPage}
        summary={
          <>
            Showing <span className="font-medium text-foreground">{shown}</span> of{" "}
            <span className="font-medium text-foreground">{total || shown}</span> schedules
          </>
        }
      />
    </Card>
  );
}
export default SchedulesTable;
