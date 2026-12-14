"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { cn } from "cn";
import { AddOnList } from "@/components/common/AddOnList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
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
import { downloadReceipt } from "@/services/donationService";

const STATUS_TONES = {
  succeeded: { badge: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  pending: { badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-600" },
  failed: { badge: "border-red-200 bg-red-50 text-red-700", dot: "bg-red-600" },
  refunded: { badge: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
};

const HEADERS = [
  { label: "Date", className: "" },
  { label: "Campaign", className: "" },
  { label: "Causes", className: "hidden sm:table-cell" },
  { label: "Base Amount", className: "" },
  { label: "Tip", className: "hidden sm:table-cell" },
  { label: "Total Amount", className: "" },
  { label: "Status", className: "hidden md:table-cell" },
  { label: "Actions", className: "text-right" },
];

function StatusBadge({ statusKey, status }) {
  const key = String(statusKey || "").toLowerCase();
  const tone = STATUS_TONES[key] || STATUS_TONES.succeeded;

  return (
    <Badge variant="outline" className={cn("gap-1.5 font-medium", tone.badge)}>
      <span className={cn("size-1.5 rounded-full", tone.dot)} />
      {status}
    </Badge>
  );
}

/**
 * One-time / Recurring. Renders nothing when the API did not send a label, so we never
 * show a wrong "One-time".
 */
function TypePill({ typeKey, label }) {
  if (!label) return null;
  const recurring = String(typeKey || "").toLowerCase() === "recurring";

  return (
    <Badge
      variant="outline"
      className={cn(
        "ml-2 shrink-0",
        recurring
          ? "border-red-200 bg-red-50 text-red-700"
          : "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </Badge>
  );
}

/**
 * A donation can carry several causes, so they render as chips the same way add-ons do.
 */
function CauseList({ causes, className = "", max = 2 }) {
  const list = (Array.isArray(causes) ? causes : []).filter(
    (cause) => cause && String(cause.name || "").trim(),
  );
  if (!list.length) return <span className="text-muted-foreground">—</span>;

  const shown = max > 0 ? list.slice(0, max) : list;
  const hiddenCount = list.length - shown.length;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {shown.map((cause, index) => (
        <Badge
          key={String(cause.id || "") || `cause-${index}`}
          variant="secondary"
          className="max-w-[160px]"
        >
          <span className="min-w-0 truncate">{cause.name}</span>
        </Badge>
      ))}
      {hiddenCount > 0 ? <Badge variant="secondary">+{hiddenCount} more</Badge> : null}
    </div>
  );
}

function DonationRow({ r, onError }) {
  const [busy, setBusy] = useState(false);

  const handleDownload = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await downloadReceipt({ donationId: r.donationId || r.id, transactionId: r.transactionId });
    } catch (e) {
      onError?.(e?.message || "Could not download receipt.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap px-4 py-3 align-top">
        <p className="text-sm font-medium text-foreground">{r.date}</p>
        <span className="mt-1 block md:hidden">
          <StatusBadge statusKey={r.statusKey} status={r.status} />
        </span>
      </TableCell>

      <TableCell className="whitespace-normal px-4 py-3 align-top">
        <div className="flex items-start">
          <p className="text-sm leading-snug text-foreground">{r.campaign}</p>
          <TypePill typeKey={r.typeKey} label={r.typeLabel} />
        </div>
        <AddOnList addons={r.addons} currency={r.currency} className="mt-1.5" max={2} />
        <div className="mt-1.5 sm:hidden">
          <CauseList causes={r.causes} />
        </div>
      </TableCell>

      <TableCell className="hidden whitespace-normal px-4 py-3 align-top sm:table-cell">
        <CauseList causes={r.causes} />
      </TableCell>

      <TableCell className="whitespace-nowrap px-4 py-3 align-top text-foreground">
        {formatCurrency(r.base, r.currency)}
        {r.tip > 0 ? (
          <span className="mt-1 block text-xs text-muted-foreground sm:hidden">
            Tip {formatCurrency(r.tip, r.currency)}
          </span>
        ) : null}
      </TableCell>

      <TableCell className="hidden whitespace-nowrap px-4 py-3 align-top text-foreground sm:table-cell">
        {r.tip > 0 ? formatCurrency(r.tip, r.currency) : "—"}
      </TableCell>

      <TableCell className="whitespace-nowrap px-4 py-3 align-top font-semibold text-foreground">
        {formatCurrency(r.total, r.currency)}
      </TableCell>

      <TableCell className="hidden px-4 py-3 align-top md:table-cell">
        <StatusBadge statusKey={r.statusKey} status={r.status} />
      </TableCell>

      <TableCell className="px-4 py-3 text-right align-top">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleDownload}
          disabled={busy}
          title="Download receipt"
          aria-label="Download receipt"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function DonationTable({ loading, rows, onError }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {HEADERS.map((header) => (
              <TableHead
                key={header.label}
                className={cn("h-11 px-4 text-xs font-semibold text-foreground", header.className)}
              >
                {header.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, rowIndex) => (
              <TableRow key={rowIndex} className="hover:bg-transparent">
                {HEADERS.map((header, cellIndex) => (
                  <TableCell
                    key={cellIndex}
                    className={cn("px-4 py-3", header.className)}
                  >
                    <Skeleton className="h-5 w-full rounded-md" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows.length ? (
            rows.map((r) => <DonationRow key={r.id} r={r} onError={onError} />)
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={HEADERS.length} className="p-0">
                <Empty className="border-0 p-6">
                  <EmptyHeader>
                    <EmptyTitle>No donations found.</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Card>
  );
}
