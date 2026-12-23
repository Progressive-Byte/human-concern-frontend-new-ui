"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

function SortableHead({ label, field, align = "left", sort, order, onSort }) {
  const active = sort === field;
  const Icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
  const ariaSort = active ? (order === "asc" ? "ascending" : "descending") : "none";

  return (
    <TableHead
      aria-sort={ariaSort}
      className={align === "right" ? "h-11 px-0 text-right" : "h-11 px-0"}
    >
      <button
        type="button"
        onClick={() => onSort?.(field)}
        className={`flex h-11 w-full items-center gap-1 px-3 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80 ${
          align === "right" ? "justify-end" : "justify-start"
        }`}
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

const SchedulesTable = ({
  items = [],
  loading = false,
  pagination = null,
  currency = "USD",
  sort = "nextDueDate",
  order = "desc",
  onSort,
  hasActiveFilters = false,
  onClearFilters,
  onPrevPage,
  onNextPage,
}) => {
  const router = useRouter();
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const totalPages = Number(pagination?.totalPages || 1);
  const shown = Math.min(total || 0, page * limit);

  const openDetail = (id) => {
    if (id) router.push(`/admin/schedules/${id}`);
  };

  return (
    <div className="space-y-4">
      <Table className={`${tableColumnClass("schedules")} min-w-[720px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Donor</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Form</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Source</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Cause</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Frequency</TableHead>
            <SortableHead
              label="Next Payment"
              field="installmentAmount"
              align="right"
              sort={sort}
              order={order}
              onSort={onSort}
            />
            <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">
              Total Amount
            </TableHead>
            <SortableHead
              label="Next Due Date"
              field="nextDueDate"
              sort={sort}
              order={order}
              onSort={onSort}
            />
            <SortableHead
              label="Status"
              field="scheduleStatus"
              sort={sort}
              order={order}
              onSort={onSort}
            />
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
              description={
                hasActiveFilters
                  ? "No recurring payments match these filters."
                  : "Recurring payments will appear here once donors start a recurring payment."
              }
              action={
                hasActiveFilters ? (
                  <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            rows.map((d, idx) => {
              const id = String(d?.donationId || "");
              const donorLabel = String(d?.donor?.label || "Unknown donor");
              const donorEmail = String(d?.donor?.email || "");
              const formName = String(d?.formName || "");
              const cause = String(d?.primaryCauseLabel || "");
              const freq = String(d?.frequencyLabel || "");
              const totalAmount = Number(d?.totalDonationAmount || 0);
              const nextDonationAmount = Number(d?.nextDonationAmount || 0);
              const nextDate = d?.nextDueDate || null;
              const status = String(d?.scheduleStatus || "");
              const rowCurrency = String(d?.currency || currency || "USD");

              return (
                <TableRow
                  key={id || `${idx}-${donorEmail}-${nextDate}`}
                  onClick={() => openDetail(id)}
                  className="group cursor-pointer hover:bg-muted/50"
                >
                  <TableCell className="h-14 max-w-[170px] px-3 py-0">
                    <div className="min-w-0">
                      {id ? (
                        <Link
                          href={`/admin/schedules/${id}`}
                          onClick={(e) => e.stopPropagation()}
                          className={buttonVariants({
                            variant: "link",
                            className: "h-auto max-w-full justify-start truncate p-0 font-medium group-hover:underline underline-offset-4",
                          })}
                          title={donorLabel}
                        >
                          {donorLabel}
                        </Link>
                      ) : (
                        <div className="truncate font-medium text-foreground">{donorLabel}</div>
                      )}
                      <div className="truncate text-xs text-muted-foreground" title={donorEmail}>
                        {donorEmail || null}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="h-14 max-w-[150px] px-3 py-0">
                    {formName ? (
                      <div className="truncate text-foreground" title={formName}>{formName}</div>
                    ) : null}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0">
                    {d?.source ? <SourceBadge source={d.source} /> : null}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0">
                    {cause ? (
                      <Badge variant="secondary" className="max-w-[150px]">
                        <span className="truncate">{cause}</span>
                      </Badge>
                    ) : null}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0">{freq || null}</TableCell>

                  <TableCell className="h-14 px-3 py-0 text-right font-semibold tabular-nums">
                    {formatCurrency(nextDonationAmount, rowCurrency)}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0 text-right font-medium tabular-nums text-muted-foreground">
                    {formatCurrency(totalAmount, rowCurrency)}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0 text-muted-foreground">
                    {nextDate ? formatDate(nextDate) : null}
                  </TableCell>

                  <TableCell className="h-14 px-3 py-0">
                    {status ? <ScheduleStatusPill status={status} /> : null}
                  </TableCell>

                  <AdminTableActionCell height="h-14">
                    <div onClick={(e) => e.stopPropagation()}>
                      <ScheduleRowActions donationId={id} />
                    </div>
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
              <span className="font-medium text-foreground">{total || shown}</span> recurring payments
              {totalPages > 1 ? (
                <>
                  {" "}· Page <span className="font-medium text-foreground">{page}</span> of{" "}
                  <span className="font-medium text-foreground">{totalPages}</span>
                </>
              ) : null}
            </>
          }
        />
      ) : null}
    </div>
  );
};

export default SchedulesTable;
