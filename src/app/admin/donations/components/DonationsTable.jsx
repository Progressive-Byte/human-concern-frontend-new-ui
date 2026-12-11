"use client";

import { useRouter } from "next/navigation";
import { AddOnList } from "@/components/common/AddOnList";
import { SourceBadge } from "@/components/common/SourceBadge";
import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const DonationsTable = ({
  items = [],
  loading = false,
  pagination = null,
  currency = "USD",
  onPrevPage,
  onNextPage,
  showingLabel,
}) => {
  const router = useRouter();

  // One page for a payment, so the row and its breakdown both open the same URL.
  const openDetail = (row) => {
    const id = String(row?.id || row?._id || "").trim();
    if (id) router.push(`/admin/donations/${encodeURIComponent(id)}`);
  };

  if (loading && (!Array.isArray(items) || items.length === 0)) return <SkeletonCard />;

  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);
  const label =
    typeof showingLabel === "function"
      ? showingLabel(shown, total || shown)
      : `Showing ${shown} of ${total || shown} transactions`;

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Transactions ({total})</h2>
      </div>

      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No transactions found.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[1200px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Payment ID</TableHead>
                <TableHead>Donor</TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Cause</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Tip</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((d, idx) => {
                const id = String(d?.id || "");
                const donorName = String(d?.donor?.name || "—");
                const donorEmail = String(d?.donor?.email || "");
                const campaignName = String(d?.campaignName || "—");
                const formName = String(d?.formName || "—");
                const causeNames = causeNamesFor(d);
                const amount = Number(d?.amount || 0);
                const tip = Number(d?.tipAmount || 0);
                // Processor fee/net are recorded when the payment settles; "—" until then.
                const fees = Number(d?.fees || 0);
                const netAmount = Number(d?.netAmount || 0);
                const status = String(d?.statusLabel || d?.status || "—");
                const createdAt = d?.createdAt;
                // Each payment is formatted in its OWN currency; one CAD row must not relabel USD ones.
                const rowCurrency = String(d?.currency || currency || "USD");
                const money = (v) => formatCurrency(Number(v || 0), rowCurrency);

                return (
                  <TableRow key={id || `${idx}-${donorEmail}-${createdAt}`}>
                    <TableCell className="px-5 py-4">
                      {d?.providerTransactionId ? (
                        <div className="min-w-0">
                          <div
                            className="max-w-[180px] truncate font-mono text-xs font-semibold text-foreground"
                            title={String(d.providerTransactionId)}
                          >
                            {String(d.providerTransactionId)}
                          </div>
                          <div className="mt-0.5 text-xs text-muted-foreground" title={id}>
                            {shortTransactionId(id)}
                          </div>
                        </div>
                      ) : (
                        <Badge variant="outline" className="font-semibold">
                          {shortTransactionId(id)}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="py-4">
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-foreground">{donorName}</div>
                        <div className="mt-1 truncate text-xs text-muted-foreground">{donorEmail || "—"}</div>
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <div className="min-w-0">
                        <div className="truncate text-foreground" title={campaignName}>{campaignName}</div>
                        <div className="mt-0.5 truncate text-xs text-muted-foreground" title={formName}>
                          {formName && formName !== "—" ? `From: ${formName}` : "—"}
                        </div>
                        <AddOnList addons={d?.addons} currency={String(d?.currency || currency)} className="mt-1.5" max={2} />
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <SourceBadge source={d?.source} />
                    </TableCell>

                    <TableCell className="py-4">
                      {causeNames.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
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

                    <TableCell className="py-4 text-right">
                      <Button
                        variant="link"
                        onClick={() => openDetail(d)}
                        title="View payment details"
                        className="h-auto p-0 font-semibold"
                      >
                        {money(amount)}
                      </Button>
                    </TableCell>

                    <TableCell className="py-4 text-right text-muted-foreground">{tip > 0 ? money(tip) : "—"}</TableCell>
                    <TableCell className="py-4 text-right text-muted-foreground">{fees > 0 ? `-${money(fees)}` : "—"}</TableCell>
                    <TableCell className="py-4 text-right text-muted-foreground">
                      {fees > 0 ? money(netAmount > 0 ? netAmount : amount - fees) : "—"}
                    </TableCell>
                    <TableCell className="py-4 text-muted-foreground">{formatDate(createdAt)}</TableCell>
                    <TableCell className="py-4">
                      <DonationStatusPill status={status} />
                    </TableCell>
                    <TableCell className="py-4 pr-5 text-right">
                      <DonationRowActions donation={d} />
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
        summary={label}
      />
    </Card>
  );
};
export default DonationsTable;
