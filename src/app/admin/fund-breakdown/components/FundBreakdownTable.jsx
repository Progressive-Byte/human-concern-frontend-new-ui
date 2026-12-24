"use client";

import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDay(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "—";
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
        className={`flex h-11 w-full items-center gap-1 px-4 text-xs font-semibold text-foreground transition-colors hover:text-foreground/80 ${
          align === "right" ? "justify-end" : "justify-start"
        }`}
      >
        <span>{label}</span>
        <Icon className={`size-3.5 ${active ? "text-foreground" : "text-muted-foreground"}`} />
      </button>
    </TableHead>
  );
}

const FundBreakdownTable = ({
  items = [],
  loading = false,
  pagination = null,
  formatAmount,
  sort = "amount",
  order = "desc",
  onSort,
  hasActiveFilters = false,
  onClearFilters,
  onPrevPage,
  onNextPage,
  onPageChange,
  onPageSizeChange,
  onOpen,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const amt = typeof formatAmount === "function" ? formatAmount : (v) => String(v ?? "");

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Payments count successful payment records. Donations count donation records. Unique donors count distinct donors.
      </p>

      <Table className={`${tableColumnClass("fund-breakdown")} min-w-[760px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableHead label="Fund Code" field="fundCode" sort={sort} order={order} onSort={onSort} />
            <SortableHead label="Amount" field="amount" align="right" sort={sort} order={order} onSort={onSort} />
            <SortableHead label="Payments" field="payments" align="right" sort={sort} order={order} onSort={onSort} />
            <TableHead className={tableHeadRightClass}>Donations</TableHead>
            <TableHead className={tableHeadRightClass}>Unique Donors</TableHead>
            <TableHead className={tableHeadRightClass}>Forms</TableHead>
            <TableHead className={tableHeadRightClass}>Campaigns</TableHead>
            <SortableHead label="Last Payment" field="lastPaymentAt" sort={sort} order={order} onSort={onSort} />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={8} height="h-14" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={8}
              title="No funds found"
              description="No funds match these filters."
              action={
                hasActiveFilters ? (
                  <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            rows.map((row, idx) => (
              <TableRow
                key={`${row?.fundCode || "unassigned"}-${idx}`}
                onClick={() => onOpen?.(row)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpen?.(row);
                  }
                }}
                role={onOpen ? "button" : undefined}
                tabIndex={onOpen ? 0 : undefined}
                aria-label={onOpen ? `Open fund ${row?.fundCode || "Unassigned"}` : undefined}
                className={`group transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${onOpen ? "cursor-pointer" : ""}`}
              >
                <TableCell className="h-14 px-4 py-0">
                  <div className="flex flex-col gap-1">
                    <Badge
                      variant="secondary"
                      className={`w-fit underline-offset-2 ${onOpen ? "group-hover:underline group-focus-visible:underline" : ""}`}
                    >
                      {row?.fundCode || "Unassigned"}
                    </Badge>
                    {row?.causes?.length ? (
                      <span className="whitespace-normal text-xs text-muted-foreground">{row.causes.join(", ")}</span>
                    ) : null}
                  </div>
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-right font-semibold">
                  {Array.isArray(row?.amountsByCurrency) && row.amountsByCurrency.length ? (
                    <div className="flex flex-col gap-0.5">
                      {row.amountsByCurrency.map((item) => (
                        <span key={item.currency}>{amt(item.amount, item.currency)}</span>
                      ))}
                    </div>
                  ) : (
                    amt(row?.amount, row?.currency)
                  )}
                </TableCell>

                <TableCell className="h-14 px-4 py-0 text-right">{Number(row?.payments || 0)}</TableCell>
                <TableCell className="h-14 px-4 py-0 text-right">{Number(row?.donationCount || 0)}</TableCell>
                <TableCell className="h-14 px-4 py-0 text-right">{Number(row?.uniqueDonors || 0)}</TableCell>
                <TableCell className="h-14 px-4 py-0 text-right">{Number(row?.formsCount || 0)}</TableCell>
                <TableCell className="h-14 px-4 py-0 text-right">{Number(row?.campaignsCount || 0)}</TableCell>
                <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatDay(row?.lastPaymentAt)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <AdminTablePagination
        page={page}
        totalPages={pagination?.totalPages}
        hasPrev={pagination?.hasPrev}
        hasNext={pagination?.hasNext}
        onPrev={onPrevPage}
        onNext={onNextPage}
        onPageChange={onPageChange}
        disabled={loading}
        summary={<PaginationSummary page={page} limit={limit} total={total} label="funds" />}
          pageSize={limit}
          onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
};

export default FundBreakdownTable;
