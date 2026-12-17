"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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

const TABLE_COLUMNS = [
  { key: "donor", label: "Donor", index: 1, fixed: true },
  { key: "form", label: "Form", index: 2 },
  { key: "source", label: "Source", index: 3 },
  { key: "cause", label: "Cause", index: 4 },
  { key: "frequency", label: "Frequency", index: 5 },
  { key: "totalAmount", label: "Total Amount", index: 6 },
  { key: "nextDonationAmount", label: "Next Donation Amount", index: 7 },
  { key: "nextDate", label: "Next Date", index: 8 },
  { key: "status", label: "Status", index: 9 },
  { key: "actions", label: "Actions", index: 10, fixed: true }
];

const SchedulesTable = ({ items = [], loading = false, pagination = null, currency = "USD", onPrevPage, onNextPage }) => {
  const router = useRouter();
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);

  return (
    <div className="space-y-4">
      <TableColumnPicker tableKey="schedules" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("schedules")} min-w-[1100px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Donor</TableHead>
            <TableHead className={tableHeadClass}>Form</TableHead>
            <TableHead className={tableHeadClass}>Source</TableHead>
            <TableHead className={tableHeadClass}>Cause</TableHead>
            <TableHead className={tableHeadClass}>Frequency</TableHead>
            <TableHead className={tableHeadRightClass}>Total Amount</TableHead>
            <TableHead className={tableHeadRightClass}>Next Donation Amount</TableHead>
            <TableHead className={tableHeadClass}>Next Date</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={10} height="h-14" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={10}
              title="No recurring payments found"
              description="No recurring payments match these filters."
            />
          ) : (
            rows.map((d, idx) => {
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
                  className="group hover:bg-muted/50"
                  onDoubleClick={() => (id ? router.push(`/admin/schedules/${id}`) : null)}
                >
                  <TableCell className="h-14 px-4 py-0">
                    <div className="min-w-0">
                      {id ? (
                        <Link
                          href={`/admin/schedules/${id}`}
                          className={buttonVariants({ variant: "link", className: "h-auto max-w-full justify-start truncate p-0 font-medium" })}
                          title={donorLabel}
                        >
                          {donorLabel}
                        </Link>
                      ) : (
                        <div className="truncate font-medium text-foreground">{donorLabel}</div>
                      )}
                      <div className="truncate text-xs text-muted-foreground" title={donorEmail || ""}>
                        {donorEmail || "—"}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">
                    <div className="max-w-[220px] truncate text-foreground" title={formName}>{formName}</div>
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">
                    <SourceBadge source={d?.source} />
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">
                    <Badge variant="secondary" className="max-w-[220px]">
                      <span className="truncate">{cause}</span>
                    </Badge>
                  </TableCell>

                  <TableCell className="h-14 px-4 py-0">{freq}</TableCell>
                  <TableCell className="h-14 px-4 py-0 text-right font-semibold">{formatCurrency(totalAmount, rowCurrency)}</TableCell>
                  <TableCell className="h-14 px-4 py-0 text-right font-semibold">{formatCurrency(nextDonationAmount, rowCurrency)}</TableCell>
                  <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDate(nextDate)}</TableCell>
                  <TableCell className="h-14 px-4 py-0">
                    <ScheduleStatusPill status={status} />
                  </TableCell>
                  <AdminTableActionCell height="h-14">
                    <ScheduleRowActions donationId={id} />
                  </AdminTableActionCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {pagination ? (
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
      ) : null}
    </div>
  );
};

export default SchedulesTable;
