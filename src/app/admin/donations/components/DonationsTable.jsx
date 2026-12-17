"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { useRouter } from "next/navigation";
import { AddOnList } from "@/components/common/AddOnList";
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
import { Button } from "@/components/ui/button";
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

const TABLE_COLUMNS = [
  { key: "paymentId", label: "Payment ID", index: 1, fixed: true },
  { key: "donor", label: "Donor", index: 2 },
  { key: "campaign", label: "Campaign", index: 3 },
  { key: "source", label: "Source", index: 4 },
  { key: "cause", label: "Cause", index: 5 },
  { key: "amount", label: "Amount", index: 6 },
  { key: "tip", label: "Tip", index: 7 },
  { key: "fee", label: "Fee", index: 8 },
  { key: "net", label: "Net", index: 9 },
  { key: "date", label: "Date", index: 10 },
  { key: "status", label: "Status", index: 11 },
  { key: "actions", label: "Actions", index: 12, fixed: true }
];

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
    <div className="space-y-4">
      <TableColumnPicker tableKey="donations" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("donations")} min-w-[1200px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Payment ID</TableHead>
            <TableHead className={tableHeadClass}>Donor</TableHead>
            <TableHead className={tableHeadClass}>Campaign</TableHead>
            <TableHead className={tableHeadClass}>Source</TableHead>
            <TableHead className={tableHeadClass}>Cause</TableHead>
            <TableHead className={tableHeadRightClass}>Amount</TableHead>
            <TableHead className={tableHeadRightClass}>Tip</TableHead>
            <TableHead className={tableHeadRightClass}>Fee</TableHead>
            <TableHead className={tableHeadRightClass}>Net</TableHead>
            <TableHead className={tableHeadClass}>Date</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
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
              description="No transactions match these filters."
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
              // Processor fee/net are recorded when the payment settles; "—" until then.
              const fees = Number(d?.fees || 0);
              const netAmount = Number(d?.netAmount || 0);
              const status = String(d?.statusLabel || d?.status || "—");
              const createdAt = d?.createdAt;
              // Each payment is formatted in its OWN currency; one CAD row must not relabel USD ones.
              const rowCurrency = String(d?.currency || currency || "USD");
              const money = (v) => formatCurrency(Number(v || 0), rowCurrency);

              return (
                <TableRow key={id || `${idx}-${donorEmail}-${createdAt}`} className="group hover:bg-muted/50">
                  <TableCell className="h-16 px-4 py-0">
                    {d?.providerTransactionId ? (
                      <div className="min-w-0">
                        <div
                          className="max-w-[180px] truncate font-mono text-xs font-semibold text-foreground"
                          title={String(d.providerTransactionId)}
                        >
                          {String(d.providerTransactionId)}
                        </div>
                        <div className="text-xs text-muted-foreground" title={id}>
                          {shortTransactionId(id)}
                        </div>
                      </div>
                    ) : (
                      <Badge variant="outline" className="font-semibold">
                        {shortTransactionId(id)}
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="h-16 max-w-[220px] px-4 py-0">
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground" title={donorName}>{donorName}</div>
                      <div className="truncate text-xs text-muted-foreground" title={donorEmail || ""}>{donorEmail || "—"}</div>
                    </div>
                  </TableCell>

                  <TableCell className="h-16 max-w-[260px] px-4 py-0">
                    <div className="min-w-0">
                      <div className="truncate text-foreground" title={campaignName}>{campaignName}</div>
                      <div className="truncate text-xs text-muted-foreground" title={formName}>
                        {formName && formName !== "—" ? `From: ${formName}` : "—"}
                      </div>
                      <AddOnList addons={d?.addons} currency={String(d?.currency || currency)} className="mt-1" max={2} />
                    </div>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
                    <SourceBadge source={d?.source} />
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0">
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

                  <TableCell className="h-16 px-4 py-0 text-right">
                    <Button
                      variant="link"
                      onClick={() => openDetail(d)}
                      title="View payment details"
                      className="h-auto p-0 font-semibold"
                    >
                      {money(amount)}
                    </Button>
                  </TableCell>

                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">{tip > 0 ? money(tip) : "—"}</TableCell>
                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">{fees > 0 ? `-${money(fees)}` : "—"}</TableCell>
                  <TableCell className="h-16 px-4 py-0 text-right text-muted-foreground">
                    {fees > 0 ? money(netAmount > 0 ? netAmount : amount - fees) : "—"}
                  </TableCell>
                  <TableCell className="h-16 px-4 py-0 text-muted-foreground">{formatDate(createdAt)}</TableCell>
                  <TableCell className="h-16 px-4 py-0">
                    <DonationStatusPill status={status} />
                  </TableCell>
                  <AdminTableActionCell height="h-16">
                    <DonationRowActions donation={d} />
                  </AdminTableActionCell>
                </TableRow>
              );
            })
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
        summary={label}
      />
    </div>
  );
};

export default DonationsTable;
