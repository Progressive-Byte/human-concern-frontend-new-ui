"use client";

import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, ChevronsUpDown, Copy } from "lucide-react";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
  tableHeadRightClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { formatCurrency } from "@/utils/helpers";
import DonationRowActions from "./DonationRowActions";
import DonationStatusPill from "./DonationStatusPill";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function shortTransactionId(id) {
  const v = String(id || "");
  if (!v) return "—";
  const tail = v.length > 6 ? v.slice(-6) : v;
  return `#${tail}`;
}

// Cause names for one row. Prefer the payment's own allocations (one per cause) so a multi-cause
// gift lists each name; fall back to the single joined label when allocations are missing.
function causeNamesFor(row) {
  const fromAllocations = (Array.isArray(row?.causeAllocations) ? row.causeAllocations : [])
    .filter((a) => a && !a.isAddOn && String(a.label || "").trim())
    .map((a) => String(a.label).trim());
  const unique = Array.from(new Set(fromAllocations));
  if (unique.length) return unique;

  const fallback = String(row?.causeLabel || "").trim();
  if (!fallback || fallback === "—") return [];
  return Array.from(new Set(fallback.split(",").map((name) => name.trim()).filter(Boolean)));
}

function SortableHead({ label, field, align = "left", sort, order, onSort }) {
  const active = sort === field;
  const icon = active ? (order === "asc" ? ChevronUp : ChevronDown) : ChevronsUpDown;
  const Icon = icon;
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

function DonationMobileCard({ d, currency = "USD", onOpen, onCopy }) {
  const id = String(d?.id || "");
  const donorName = String(d?.donor?.name || "—");
  const donorEmail = String(d?.donor?.email || "");
  const campaignName = String(d?.campaignName || "").trim();
  const formName = String(d?.formName || "").trim();
  const causeNames = causeNamesFor(d);
  const amount = Number(d?.amount || 0);
  const tip = Number(d?.tipAmount || 0);
  const fees = Number(d?.fees || 0);
  const netAmount = Number(d?.netAmount || 0);
  const status = String(d?.statusLabel || d?.status || "—");
  const createdAt = d?.createdAt;
  const rowCurrency = String(d?.currency || currency || "USD");
  const money = (v) => formatCurrency(Number(v || 0), rowCurrency);
  const paymentId = d?.providerTransactionId || shortTransactionId(id);

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onOpen?.(d)}
            className="block break-words text-left font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2"
          >
            {donorName}
          </button>
          {donorEmail ? (
            <div className="mt-0.5 break-words text-xs text-muted-foreground">{donorEmail}</div>
          ) : null}
        </div>
        <DonationRowActions donation={d} />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-muted-foreground">Amount</div>
          <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
            {money(amount)}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <DonationStatusPill status={status} />
          <div className="text-xs text-muted-foreground">{formatDate(createdAt)}</div>
        </div>
      </div>

      {campaignName && campaignName !== "—" ? (
        <div className="break-words text-sm font-medium text-foreground">{campaignName}</div>
      ) : null}
      {formName && formName !== "—" ? (
        <div className="break-words text-xs text-muted-foreground">From: {formName}</div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
        <span className="max-w-full break-all font-mono text-foreground">{paymentId}</span>
        {d?.providerTransactionId ? (
          <button
            type="button"
            onClick={() => onCopy?.(d.providerTransactionId, "Payment ID")}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded px-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            Copy
          </button>
        ) : null}
        {d?.source ? <SourceBadge source={d.source} /> : null}
        {causeNames.length ? (
          <Badge variant="secondary" className="max-w-full">
            <span className="break-words">{causeNames[0]}</span>
          </Badge>
        ) : null}
        {causeNames.length > 1 ? (
          <Badge variant="outline" className="shrink-0">+{causeNames.length - 1}</Badge>
        ) : null}
      </div>

      {tip > 0 || fees > 0 ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {tip > 0 ? (
            <span>Covered fee: <span className="text-foreground">{money(tip)}</span></span>
          ) : null}
          {fees > 0 ? (
            <>
              <span>Processing fee: <span className="text-foreground">-{money(fees)}</span></span>
              <span>
                Net received:{" "}
                <span className="text-foreground">{money(netAmount > 0 ? netAmount : amount - fees)}</span>
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const DonationsTable = ({
  items = [],
  loading = false,
  pagination = null,
  currency = "USD",
  summaryByCurrency = [],
  sort = "createdAt",
  order = "desc",
  onSort,
  hasActiveFilters = false,
  onClearFilters,
  onPrevPage,
  onNextPage,
  onPageChange,
  onPageSizeChange,
}) => {
  const router = useRouter();
  const toast = useToast();

  // One page for a payment, so the row and its breakdown both open the same URL.
  const openDetail = (row) => {
    const id = String(row?.id || row?._id || "").trim();
    if (id) router.push(`/admin/donations/${encodeURIComponent(id)}`);
  };

  async function copyValue(value, label) {
    try {
      if (!value || !navigator?.clipboard?.writeText) throw new Error("Copy not supported");
      await navigator.clipboard.writeText(String(value));
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy not supported");
    }
  }

  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limitValue = Number(pagination?.limit || 20);

  const emptyAction = hasActiveFilters ? (
    <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
      Clear filters
    </Button>
  ) : null;

  return (
    <div className="space-y-4">
      {summaryByCurrency.length ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {summaryByCurrency.map((row) => {
            const parts = [`${Number(row.totalTransactions || 0).toLocaleString()} transactions`];
            if (Number(row.totalAmount || 0) > 0) {
              parts.push(`Total ${formatCurrency(Number(row.totalAmount), row.currency)}`);
            }
            if (Number(row.netCollected || 0) > 0) {
              parts.push(`Net ${formatCurrency(Number(row.netCollected), row.currency)}`);
            }
            return (
              <span key={row.currency}>
                {summaryByCurrency.length > 1 ? `${row.currency}: ` : ""}
                {parts.join(" · ")}
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-4 w-1/3 rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border border-dashed bg-card px-5 py-10">
            <EmptyHeader>
              <EmptyTitle>No transactions found</EmptyTitle>
              <EmptyDescription>
                {hasActiveFilters
                  ? "No transactions match these filters."
                  : "Transactions will appear here once donations are created."}
              </EmptyDescription>
            </EmptyHeader>
            {emptyAction}
          </Empty>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-xl bg-card">
            {rows.map((d, idx) => (
              <DonationMobileCard
                key={String(d?.id || `${idx}-${d?.donor?.email || ""}-${d?.createdAt || ""}`)}
                d={d}
                currency={currency}
                onOpen={openDetail}
                onCopy={copyValue}
              />
            ))}
          </div>
        )}
      </div>

      <div className="hidden sm:block">
      <Table containerClassName="hc-table-scroll" className={`${tableColumnClass("donations")} min-w-[760px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Donor</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Payment ID</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Campaign</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Source</TableHead>
            <TableHead className="h-11 px-3 text-xs font-semibold text-foreground">Cause</TableHead>
            <SortableHead label="Amount" field="amount" align="right" sort={sort} order={order} onSort={onSort} />
            <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">Covered fee</TableHead>
            <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">Processing fee</TableHead>
            <TableHead className="h-11 px-3 text-right text-xs font-semibold text-foreground">Net received</TableHead>
            <SortableHead label="Status" field="status" sort={sort} order={order} onSort={onSort} />
            <SortableHead label="Date" field="createdAt" sort={sort} order={order} onSort={onSort} />
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={12} height="h-16" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={12}
              title="No transactions found"
              description={
                hasActiveFilters
                  ? "No transactions match these filters."
                  : "Transactions will appear here once donations are created."
              }
              action={emptyAction}
            />
          ) : (
            rows.map((d, idx) => {
              const id = String(d?.id || "");
              const donorName = String(d?.donor?.name || "—");
              const donorEmail = String(d?.donor?.email || "");
              const campaignName = String(d?.campaignName || "—");
              const formName = String(d?.formName || "—");
              const causeNames = causeNamesFor(d);
              const amount = Number(d?.amount || 0);
              const tip = Number(d?.tipAmount || 0);
              // Processor fee/net are recorded when the payment settles; blank until then.
              const fees = Number(d?.fees || 0);
              const netAmount = Number(d?.netAmount || 0);
              const status = String(d?.statusLabel || d?.status || "—");
              const createdAt = d?.createdAt;
              // Each payment is formatted in its OWN currency; one CAD row must not relabel USD ones.
              const rowCurrency = String(d?.currency || currency || "USD");
              const money = (v) => formatCurrency(Number(v || 0), rowCurrency);

              return (
                <TableRow
                  key={id || `${idx}-${donorEmail}-${createdAt}`}
                  onClick={() => openDetail(d)}
                  className="group cursor-pointer hover:bg-muted/50"
                >
                  <TableCell className="h-16 max-w-[150px] px-3 py-0">
                    <div className="min-w-0">
                      <Button
                        variant="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(d);
                        }}
                        title={donorName}
                        className="h-auto max-w-full justify-start truncate p-0 font-medium group-hover:underline underline-offset-4"
                      >
                        {donorName}
                      </Button>
                      <div className="truncate text-xs text-muted-foreground" title={donorEmail || ""}>
                        {donorEmail || null}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 max-w-[170px] px-3 py-0">
                    <div className="flex min-w-0 items-center gap-1">
                      <Button
                        variant="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(d);
                        }}
                        title={String(d?.providerTransactionId || id)}
                        className="h-auto min-w-0 justify-start p-0 font-mono text-xs font-semibold group-hover:underline underline-offset-2"
                      >
                        <span className="block max-w-[150px] truncate">
                          {d?.providerTransactionId || shortTransactionId(id)}
                        </span>
                      </Button>
                      {d?.providerTransactionId ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Copy payment ID"
                          className="shrink-0 text-muted-foreground"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyValue(d.providerTransactionId, "Payment ID");
                          }}
                        >
                          <Copy />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>

                  <TableCell className="h-16 max-w-[170px] px-3 py-0">
                    <div className="min-w-0">
                      <div className="truncate text-foreground" title={campaignName}>{campaignName}</div>
                      <div className="truncate text-xs text-muted-foreground" title={formName}>
                        {formName && formName !== "—" ? `From: ${formName}` : null}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0">
                    {d?.source ? <SourceBadge source={d.source} /> : null}
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0">
                    {causeNames.length === 0 ? null : (
                      <div className="flex max-w-[130px] items-center gap-1.5" title={causeNames.join(", ")}>
                        <Badge variant="secondary" className="max-w-[105px]">
                          <span className="truncate">{causeNames[0]}</span>
                        </Badge>
                        {causeNames.length > 1 ? (
                          <Badge variant="outline" className="shrink-0">+{causeNames.length - 1}</Badge>
                        ) : null}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0 text-right">
                    <Button
                      variant="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetail(d);
                      }}
                      title="View payment details"
                      className="h-auto p-0 font-semibold tabular-nums"
                    >
                      {money(amount)}
                    </Button>
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0 text-right text-muted-foreground">
                    {tip > 0 ? <span className="tabular-nums">{money(tip)}</span> : null}
                  </TableCell>
                  <TableCell className="h-16 px-3 py-0 text-right text-muted-foreground">
                    {fees > 0 ? <span className="tabular-nums">-{money(fees)}</span> : null}
                  </TableCell>
                  <TableCell className="h-16 px-3 py-0 text-right text-muted-foreground">
                    {fees > 0 ? (
                      <span className="tabular-nums">{money(netAmount > 0 ? netAmount : amount - fees)}</span>
                    ) : null}
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0">
                    <DonationStatusPill status={status} />
                  </TableCell>

                  <TableCell className="h-16 px-3 py-0 text-muted-foreground">{formatDate(createdAt)}</TableCell>

                  <AdminTableActionCell height="h-16">
                    <div onClick={(e) => e.stopPropagation()}>
                      <DonationRowActions donation={d} />
                    </div>
                  </AdminTableActionCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      </div>

      <AdminTablePagination
        page={page}
        totalPages={pagination?.totalPages}
        hasPrev={pagination?.hasPrev}
        hasNext={pagination?.hasNext}
        onPrev={onPrevPage}
        onNext={onNextPage}
        onPageChange={onPageChange}
        disabled={loading}
        summary={<PaginationSummary page={page} limit={limitValue} total={total} label="transactions" />}
        pageSize={limitValue}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
};

export default DonationsTable;
