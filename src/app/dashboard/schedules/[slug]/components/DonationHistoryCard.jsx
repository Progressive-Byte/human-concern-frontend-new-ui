"use client";

import { useState } from "react";
import { Download, Loader2, Pencil } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { downloadReceipt, retryUserInstallment, skipUserInstallment, updateUserInstallmentAmount } from "@/services/donationService";

const causeBadgeStyles = {
  Zakat:     "border-emerald-200 bg-emerald-50 text-emerald-700",
  Sadaqah:   "border-amber-200 bg-amber-50 text-amber-700",
  Emergency: "border-red-200 bg-red-50 text-red-700",
  Fitrana:   "border-blue-200 bg-blue-50 text-blue-700",
};

// The API sends a derived `state` covering every payment outcome; the label the donor sees comes
// from here so all six stay distinguishable (scheduled / successful / failed / skipped / missed,
// with "retried" shown as a marker beside the outcome).
const STATE_LABELS = {
  scheduled: "Scheduled",
  successful: "Successful",
  failed: "Failed",
  missed: "Missed",
  skipped: "Skipped",
  superseded: "Replaced",
  refunded: "Refunded",
  requires_action: "Action Required",
  processing: "Processing",
  pending: "Pending",
};

const STATE_TONES = {
  successful: "border-emerald-200 bg-emerald-50 text-emerald-700",
  succeeded: "border-emerald-200 bg-emerald-50 text-emerald-700",
  failed: "border-red-200 bg-red-50 text-red-700",
  missed: "border-red-200 bg-red-50 text-red-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  processing: "border-amber-200 bg-amber-50 text-amber-700",
  requires_action: "border-amber-200 bg-amber-50 text-amber-700",
  refunded: "bg-muted text-muted-foreground",
  scheduled: "bg-muted text-muted-foreground",
  skipped: "bg-muted text-muted-foreground",
  superseded: "bg-muted text-muted-foreground",
};

function toneFor(key) {
  return STATE_TONES[String(key || "").toLowerCase()] || "bg-muted text-muted-foreground";
}

function formatShortDate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return ""; }
}

const HEADERS = ["Date", "Amount", "Cause", "Status", "Receipt"];

// Mirrors the API rules so we never offer an edit that would be rejected.
const EDITABLE_ROW_STATUSES = new Set(["pending", "failed"]);
const EDITABLE_SCHEDULE_STATUSES = new Set(["active", "paused"]);

function HistoryRow({ row, currency, donationId, onError, onSaved, scheduleStatusKey, installmentBaseAmount, skipEligible, onRequestSkip, onRequestRetry, canModifySchedule = true, openEnded = false }) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const date = formatShortDate(row?.date) || "—";
  const amount = Number(row?.amount ?? 0);
  const cur = String(row?.currency || currency);
  const causes = Array.isArray(row?.causes) ? row.causes : [];
  const causeLabel = String(causes?.[0]?.label || "").trim() || "—";
  const rowStatusKey = String(row?.status?.key || "").trim().toLowerCase();
  const rowStatusLabel = String(row?.status?.label || "").trim() || "—";
  const transactionId = String(row?.transactionId || "").trim();
  const targetDonationId = String(row?.donationId || donationId || "").trim();
  const isSkipped = Boolean(row?.skipped) || String(row?.planState || "").toLowerCase() === "skipped_by_donor";
  const isMissed = Boolean(row?.missed);
  const retryCount = Number(row?.retryCount) || 0;
  const receiptAvailable = rowStatusKey === "succeeded" && !isSkipped;

  // Prefer the API's derived state so Missed/Scheduled/etc. read correctly; fall back to the raw
  // status label for older payloads.
  const rowState = String(row?.state || "").trim().toLowerCase();
  const stateKey = rowState || rowStatusKey;
  const stateLabel = STATE_LABELS[rowState] || rowStatusLabel;

  // Mirrors the API rule so we never offer an edit that would be rejected. The form-level
  // "flexible recurring schedule" setting also locks the whole plan for the donor.
  const dueAt = row?.date ? new Date(row.date).getTime() : NaN;
  const canEdit = !openEnded
    && canModifySchedule !== false
    && !isSkipped
    && Boolean(transactionId)
    && EDITABLE_SCHEDULE_STATUSES.has(String(scheduleStatusKey || "").toLowerCase())
    && EDITABLE_ROW_STATUSES.has(rowStatusKey)
    && Number.isFinite(dueAt)
    && dueAt > Date.now();
  // Same eligibility as the amount edit, plus "not the last remaining payment" (the API refuses it).
  // An open-ended plan is charged forever, so it has no skip option either.
  const canSkip = canEdit && !openEnded && Boolean(skipEligible);
  // Retrying is NOT a schedule change — it just attempts the payment the donor already committed
  // to — so it stays available even when flexible scheduling is off. The API decides eligibility.
  const canRetry = Boolean(row?.canRetry) && Boolean(transactionId);

  // The FIRST payment's stored amount includes the one-time tip + add-ons, so the donor
  // edits the base and the API keeps the extras on top.
  const rowBase = Number.isFinite(Number(row?.baseAmount)) ? Number(row.baseAmount) : amount;
  const extras = Number(row?.extrasAmount) || 0;

  const base = Number(installmentBaseAmount);
  const isCustomAmount = Number.isFinite(base) && base > 0 && Math.abs(rowBase - base) > 0.005;

  const startEditing = () => {
    setDraft(String(rowBase));
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setDraft("");
  };

  const saveAmount = async () => {
    const next = Number(draft);
    if (!Number.isFinite(next) || next <= 0) {
      onError?.("Enter an amount greater than 0.");
      return;
    }
    if (Math.abs(next - rowBase) < 0.005) {
      cancelEditing();
      return;
    }

    setSaving(true);
    try {
      await updateUserInstallmentAmount({
        scheduleId: targetDonationId,
        installmentId: transactionId,
        amount: next,
      });
      setEditing(false);
      setDraft("");
      onSaved?.();
    } catch (e) {
      onError?.(e?.message || "Could not update this payment.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!targetDonationId || !transactionId || !receiptAvailable || busy) return;
    setBusy(true);
    try {
      await downloadReceipt({ donationId: targetDonationId, transactionId });
    } catch (e) {
      onError?.(e?.message || "Could not download receipt.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <TableRow className={isSkipped ? "opacity-60" : "hover:bg-muted/50"}>
      <TableCell className="font-medium text-foreground">
        <div className="flex items-center gap-2">
          <span>{date}</span>
          {isSkipped ? <Badge variant="secondary">Skipped</Badge> : null}
          {isMissed && !isSkipped ? <Badge variant="destructive">Missed</Badge> : null}
        </div>
      </TableCell>
      <TableCell>
        {editing ? (
          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              value={draft}
              autoFocus
              disabled={saving}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveAmount();
                if (e.key === "Escape") cancelEditing();
              }}
              className="h-8 w-24"
            />
            <Button type="button" size="xs" onClick={saveAmount} disabled={saving}>
              {saving ? "…" : "Save"}
            </Button>
            <Button type="button" variant="ghost" size="xs" onClick={cancelEditing} disabled={saving}>
              Cancel
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap font-semibold text-foreground">{formatCurrency(amount, cur)}</span>
            {extras > 0 ? (
              <span
                className="whitespace-nowrap text-xs text-muted-foreground"
                title="Add-ons are charged once with the first payment; the platform tip is added to every payment"
              >
                incl. {formatCurrency(extras, cur)}
              </span>
            ) : null}
            {!isSkipped && isCustomAmount ? (
              <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700" title="This payment's amount was changed">
                Custom
              </Badge>
            ) : null}
            {canRetry ? (
              <Button
                type="button"
                size="xs"
                onClick={() => onRequestRetry?.(row)}
                title="Retry this payment"
                aria-label="Retry this payment"
                className="bg-[#EA3335] text-white hover:bg-[#C52B2D]"
              >
                Retry Payment
              </Button>
            ) : null}
            {canEdit ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={startEditing}
                title="Change this payment's amount"
                aria-label="Change this payment's amount"
              >
                <Pencil />
              </Button>
            ) : null}
            {canSkip ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onRequestSkip?.(row)}
                title="Skip this payment"
                aria-label="Skip this payment"
              >
                Skip
              </Button>
            ) : null}
          </div>
        )}
      </TableCell>
      <TableCell>
        <Badge variant="outline" className={causeBadgeStyles[causeLabel] ?? "bg-muted text-muted-foreground"}>
          {causeLabel}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={cn("gap-1.5", toneFor(stateKey))}>
            <span className="size-1.5 rounded-full bg-current" />
            {stateLabel}
          </Badge>
          {retryCount > 0 ? (
            <Badge variant="secondary" title={`Retried ${retryCount} time${retryCount === 1 ? "" : "s"}`}>
              Retried ×{retryCount}
            </Badge>
          ) : null}
        </div>
      </TableCell>
      <TableCell>
        {receiptAvailable && transactionId ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={handleDownload}
            disabled={busy || !targetDonationId}
            title="Download receipt"
            aria-label="Download receipt"
          >
            {busy ? <Loader2 className="animate-pulse" /> : <Download />}
          </Button>
        ) : (
          <span
            className="text-muted-foreground"
            title={receiptAvailable ? undefined : "Receipt is available once the payment is confirmed."}
          >
            —
          </span>
        )}
      </TableCell>
    </TableRow>
  );
}

export function DonationHistoryCard({
  loading,
  history,
  currency,
  donationId,
  onError,
  onSaved,
  scheduleStatusKey,
  installmentBaseAmount,
  canModifySchedule = true,
  openEnded = false,
}) {
  const [pendingAction, setPendingAction] = useState(null);
  const [working, setWorking] = useState(false);

  // Skipped rows stay visible but no longer count toward the plan, so the confirm dialog quotes the
  // donor's real commitment before and after.
  const activeRows = history.filter((row) => !row?.skipped);
  const totalPlanned = activeRows.reduce((sum, row) => sum + (Number(row?.amount) || 0), 0);
  // The API refuses to skip the last remaining payment, so we never offer an action it would reject.
  const skipEligible = activeRows.length > 1;

  const confirmAction = async () => {
    const row = pendingAction?.row;
    const transactionId = String(row?.transactionId || "").trim();
    const scheduleId = String(row?.donationId || donationId || "").trim();
    if (!transactionId || !scheduleId || working) return;
    const isRetry = pendingAction?.type === "retry";
    setWorking(true);
    try {
      if (isRetry) await retryUserInstallment({ scheduleId, installmentId: transactionId });
      else await skipUserInstallment({ scheduleId, installmentId: transactionId });
      setPendingAction(null);
      onSaved?.();
    } catch (e) {
      onError?.(e?.message || `Could not ${isRetry ? "retry" : "skip"} this payment.`);
    } finally {
      setWorking(false);
    }
  };

  const newTotal = Math.max(0, totalPlanned - (Number(pendingAction?.row?.amount) || 0));
  const isRetryAction = pendingAction?.type === "retry";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Donation History</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {openEnded ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
            This recurring donation runs forever until you cancel it, so payments keep being taken every period.
            Only completed payments and the next scheduled one are shown.
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow>
              {HEADERS.map((header) => (
                <TableHead key={header}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : history.length ? (
              history.map((row, index) => (
                <HistoryRow
                  key={String(row?.transactionId || index)}
                  row={row}
                  currency={currency}
                  donationId={donationId}
                  onError={onError}
                  onSaved={onSaved}
                  scheduleStatusKey={scheduleStatusKey}
                  installmentBaseAmount={installmentBaseAmount}
                  skipEligible={skipEligible}
                  onRequestSkip={(r) => setPendingAction({ type: "skip", row: r })}
                  onRequestRetry={(r) => setPendingAction({ type: "retry", row: r })}
                  canModifySchedule={canModifySchedule}
                  openEnded={openEnded}
                />
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                  No donations found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open && !working) setPendingAction(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{isRetryAction ? "Retry this payment?" : "Skip this payment?"}</DialogTitle>
            <DialogDescription>
              {isRetryAction ? (
                <>
                  We&apos;ll try to charge{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(Number(pendingAction?.row?.amount) || 0, currency)}
                  </span>{" "}
                  for the payment on {formatShortDate(pendingAction?.row?.date) || "this date"} again, using your
                  saved payment method.
                </>
              ) : (
                <>
                  Skip the payment on {formatShortDate(pendingAction?.row?.date) || "this date"}? Your schedule total
                  drops from{" "}
                  <span className="font-semibold text-foreground">{formatCurrency(totalPlanned, currency)}</span> to{" "}
                  <span className="font-semibold text-foreground">{formatCurrency(newTotal, currency)}</span>. This
                  can&apos;t be undone.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingAction(null)} disabled={working}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={isRetryAction ? "default" : "destructive"}
              onClick={confirmAction}
              disabled={working}
            >
              {working
                ? isRetryAction
                  ? "Retrying…"
                  : "Skipping…"
                : isRetryAction
                  ? "Retry payment"
                  : "Skip payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
