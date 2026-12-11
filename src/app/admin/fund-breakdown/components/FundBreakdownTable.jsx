"use client";

import AdminSelect from "@/app/admin/components/AdminSelect";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SORT_OPTIONS = [
  { value: "amount:desc", label: "Amount (high → low)" },
  { value: "amount:asc", label: "Amount (low → high)" },
  { value: "fundCode:asc", label: "Cause code (A → Z)" },
  { value: "payments:desc", label: "Payments (high → low)" },
  { value: "lastPaymentAt:desc", label: "Last payment (newest)" },
];

function formatDay(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

const FundBreakdownTable = ({
  items = [],
  loading = false,
  pagination = null,
  formatAmount,
  sort,
  order,
  onChangeSort,
  onPrevPage,
  onNextPage,
  onOpen,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);
  const amt = typeof formatAmount === "function" ? formatAmount : (v) => String(v ?? "");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">All Funds ({total})</h2>
        <AdminSelect
          value={`${sort}:${order}`}
          onChange={(next) => {
            const [nextSort, nextOrder] = String(next || "").split(":");
            onChangeSort?.(nextSort, nextOrder);
          }}
          options={SORT_OPTIONS}
          ariaLabel="Sort funds"
          className="h-8 w-full sm:w-[230px]"
        />
      </div>

      <Table className="min-w-[1000px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Cause Code</TableHead>
            <TableHead className={tableHeadRightClass}>Amount</TableHead>
            <TableHead className={tableHeadRightClass}>Payments</TableHead>
            <TableHead className={tableHeadRightClass}>Donations</TableHead>
            <TableHead className={tableHeadRightClass}>Donors</TableHead>
            <TableHead className={tableHeadRightClass}>Forms</TableHead>
            <TableHead className={tableHeadRightClass}>Campaigns</TableHead>
            <TableHead className={tableHeadClass}>Last Payment</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={8} height="h-14" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow colSpan={8} title="No funds found" description="No funds match these filters." />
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
                className={`hover:bg-muted/50 ${onOpen ? "cursor-pointer" : ""}`}
              >
                <TableCell className="h-14 px-4 py-0">
                  <div className="flex flex-col gap-1">
                    <Badge variant="secondary" className="w-fit">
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
        summary={
          <>
            Showing <span className="font-medium text-foreground">{shown}</span> of{" "}
            <span className="font-medium text-foreground">{total || shown}</span> funds
          </>
        }
      />
    </div>
  );
};

export default FundBreakdownTable;
