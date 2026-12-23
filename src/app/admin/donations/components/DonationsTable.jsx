"use client";

import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronUp, ChevronsUpDown, Clock, Copy, RotateCcw, X } from "lucide-react";
import { AddOnList } from "@/components/common/AddOnList";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import DonationRowActions from "./DonationRowActions";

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

function statusMeta(status) {
  const key = String(status || "").toLowerCase();
  if (key === "completed" || key === "succeeded") {
    return { label: "Completed", Icon: Check, tone: "text-emerald-600" };
  }
  if (key === "failed") {
    return { label: "Failed", Icon: X, tone: "text-red-600" };
  }
  if (key === "pending") {
    return { label: "Pending", Icon: Clock, tone: "text-amber-600" };
  }
  if (key === "processing") {
    return { label: "Processing", Icon: Clock, tone: "text-amber-600" };
  }
  if (key === "refunded") {
    return { label: "Refunded", Icon: RotateCcw, tone: "text-muted-foreground" };
  }
  return { label: key || "Unknown", Icon: null, tone: "text-muted-foreground" };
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

const DonationsTable = ({
  items = [],
  loading = false,
  pagination = null,
  currency = "USD",
  sort = "createdAt",
  order = "desc",
  onSort,
  hasActiveFilters = false,
  onClearFilters,
  onPrevPage,
  onNextPage,
  showingLabel,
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
  const shown = Math.min(total || 0, page * limitValue);
  const label =
    typeof showingLabel === "function"
      ? showingLabel(shown, total || shown)
      : `Showing ${shown} of ${total || shown} transactions`;

  return (
    <div className="space-y-4">
      <TooltipProvider delay={100}>
        <Table className={`${tableColumnClass("donations")} min-w-[760px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Payment ID</TableHead>
            <TableHead className={tableHeadClass}>Donor</TableHead>
            <SortableHead label="Amount" field="amount" align="right" sort={sort} order={order} onSort={onSort} />
            <SortableHead label="Date" field="createdAt" sort={sort} order={order} onSort={onSort} />
            <TableHead className={tableHeadClass}>Campaign</TableHead>
            <TableHead className={tableHeadClass}>Source</TableHead>
            <TableHead className={tableHeadClass}>Cause</TableHead>
            <TableHead className={tableHeadRightClass}>Covered fee</TableHead>
            <TableHead className={tableHeadRightClass}>Processing fee</TableHead>
            <TableHead className={tableHeadRightClass}>Net received</TableHead>
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={11} height="h-16" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={11}
              title="No transactions found"
              description={
                hasActiveFilters
                  ? "No transactions match these filters."
                  : "Transactions will appear here once donations are created."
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
              const status = statusMeta(d?.statusLabel || d?.status);
              const StatusIcon = status.Icon;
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
                  <TableCell className="h-16 max-w-[190px] px-4 py-0">
                    <div className="flex min-w-0 items-center gap-1">
                      <Button
                        variant="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(d);
                        }}
                        title={String(d?.providerTransactionId || id)}
                        className="h-auto min-w-0 justify-start p-0 font-mono text-xs font-semibold"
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

                  <TableCell className="h-16 max-w-[220px] px-4 py-0">
                    <div className="min-w-0">
                      <Button
                        variant="link"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(d);
                        }}
                        title={donorName}
                        className="h-auto max-w-full justify-start truncate p-0 font-medium"
                      >
                        {donorName}
                      </Button>
                      <div className="truncate text-xs text-muted-foreground" title={donorEmail || ""}>
                        {donorEmail || null}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0 text-right">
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

                  <TableCell className="h-16 px-4 py-0">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <span>{formatDate(createdAt)}</span>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <span
                              aria-label={`Status: ${status.label}`}
                              tabIndex={0}
                              className={`inline-flex size-5 items-center justify-center rounded-full ${status.tone} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                            >
                              {StatusIcon ? (
                                <StatusIcon className="size-3.5" />
                              ) : (
                                <span className="size-1.5 rounded-full bg-current" />
                              )}
                            </span>
                          }
                        />
                        <TooltipContent side="top" sideOffset={6}>
                          {status.label}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 max-w-[260px] px-4 py-0">
                    <div className="min-w-0">
                      <div className="truncate text-foreground" title={campaignName}>{campaignName}</div>
                      <div className="truncate text-xs text-muted-foreground" title={formName}>
                        {formName && formName !== "—" ? `From: ${formName}` : null}
                      </div>
                      <AddOnList addons={d?.addons} currency={String(d?.currency || currency)} className="mt-1" max={2} />
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    {d?.source ? <SourceBadge source={d.source} /> : null}
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    {causeNames.length === 0 ? null : (
                      <div className="flex max-w-[220px] items-center gap-1.5" title={causeNames.join(", ")}>
                        <Badge variant="secondary" className="max-w-[180px]">
                          <span className="truncate">{causeNames[0]}</span>
                        </Badge>
                        {causeNames.length > 1 ? (
                          <Badge variant="outline" className="shrink-0">+{causeNames.length - 1}</Badge>
                        ) : null}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">
                    {tip > 0 ? <span className="tabular-nums">{money(tip)}</span> : null}
                  </TableCell>
                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">
                    {fees > 0 ? <span className="tabular-nums">-{money(fees)}</span> : null}
                  </TableCell>
                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">
                    {fees > 0 ? (
                      <span className="tabular-nums">{money(netAmount > 0 ? netAmount : amount - fees)}</span>
                    ) : null}
                  </TableCell>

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
      </TooltipProvider>

      <AdminTablePagination
        page={page}
        totalPages={pagination?.totalPages}
        hasPrev={pagination?.hasPrev}
        hasNext={pagination?.hasNext}
        onPrev={onPrevPage}
        onNext={onNextPage}
        summary={label}
      />
    </div>
  );
};

export default DonationsTable;
