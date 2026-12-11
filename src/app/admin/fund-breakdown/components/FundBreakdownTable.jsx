"use client";

import AdminSelect from "@/app/admin/components/AdminSelect";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Badge } from "@/components/ui/badge";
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

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <Skeleton className="h-6 w-52 rounded-md" />
        <Skeleton className="h-8 w-40 rounded-lg" />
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
  if (loading && (!Array.isArray(items) || items.length === 0)) return <SkeletonCard />;

  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);
  const amt = typeof formatAmount === "function" ? formatAmount : (v) => String(v ?? "");

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Funds ({total})</h2>

        <AdminSelect
          value={`${sort}:${order}`}
          onChange={(next) => {
            const [nextSort, nextOrder] = String(next || "").split(":");
            onChangeSort?.(nextSort, nextOrder);
          }}
          options={SORT_OPTIONS}
          ariaLabel="Sort funds"
          className="w-full sm:w-[230px]"
        />
      </div>

      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No funds found.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1000px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Cause Code</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Payments</TableHead>
                <TableHead className="text-right">Donations</TableHead>
                <TableHead className="text-right">Donors</TableHead>
                <TableHead className="text-right">Forms</TableHead>
                <TableHead className="text-right">Campaigns</TableHead>
                <TableHead className="pr-5">Last Payment</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((row, idx) => (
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
                  className={onOpen ? "cursor-pointer" : ""}
                >
                  <TableCell className="px-5 py-4 align-top">
                    <div className="flex flex-col gap-1">
                      <Badge variant="secondary" className="w-fit">
                        {row?.fundCode || "Unassigned"}
                      </Badge>
                      {row?.causes?.length ? (
                        <span className="whitespace-normal text-xs text-muted-foreground">{row.causes.join(", ")}</span>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="py-4 text-right align-top font-semibold">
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

                  <TableCell className="py-4 text-right align-top">{Number(row?.payments || 0)}</TableCell>
                  <TableCell className="py-4 text-right align-top">{Number(row?.donationCount || 0)}</TableCell>
                  <TableCell className="py-4 text-right align-top">{Number(row?.uniqueDonors || 0)}</TableCell>
                  <TableCell className="py-4 text-right align-top">{Number(row?.formsCount || 0)}</TableCell>
                  <TableCell className="py-4 text-right align-top">{Number(row?.campaignsCount || 0)}</TableCell>
                  <TableCell className="py-4 pr-5 align-top text-muted-foreground">{formatDay(row?.lastPaymentAt)}</TableCell>
                </TableRow>
              ))}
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
            <span className="font-medium text-foreground">{total || shown}</span> funds
          </>
        }
      />
    </Card>
  );
};

export default FundBreakdownTable;
