"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Loader2, RefreshCw, SkipForward, Trash2 } from "lucide-react";
import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";
import CountdownTimer from "@/components/common/CountdownTimer";
import { ScheduleActionModal } from "@/components/common/ScheduleActionModal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { classifyBankFailure, getUserFacingErrorMessage } from "@/utils/errorMaps";
import { cancelUserSchedule } from "@/services/donationService";

const CHALLENGE_STATUSES = [
  "requires_action",
  "pending_retry_scheduled",
  "retriable_but_waiting_donor_action",
  "permanently_failed_max_retries",
  "pending_bank_transfer_manual_match",
];

function getStatusKey(schedule) {
  if (!schedule) return "";
  const explicit = String(schedule?.status?.key || schedule?.statusKey || schedule?.orchestrationStatus || "").trim().toLowerCase();
  if (explicit) return explicit;
  const meta = String(schedule?.metadata?.orchestrationStatus || schedule?.metadata?.challengeStatus || "").trim().toLowerCase();
  if (meta) return meta;
  const label = String(schedule?.status?.label || schedule?.status || "").trim().toLowerCase().replace(/\s+/g, "_");
  return label;
}

function classify(key) {
  const k = String(key || "").trim().toLowerCase();
  if (k.includes("requires_action")) return "requires_action";
  if (k.includes("pending_retry")) return "pending_retry_scheduled";
  if (k.includes("retriable_but_waiting") || k.includes("waiting_donor")) return "retriable_but_waiting_donor_action";
  if (k.includes("permanently_failed") || k.includes("max_retries")) return "permanently_failed_max_retries";
  if (k.includes("bank_transfer") || k.includes("manual_match")) return "pending_bank_transfer_manual_match";
  return "";
}

function isChallenge(key) {
  const cat = classify(key);
  return !!cat && CHALLENGE_STATUSES.includes(cat);
}

function buildInstallmentId(schedule) {
  if (!schedule) return "";
  return String(
    schedule?.nextInstallmentId ||
    schedule?.nextDonation?.installmentId ||
    schedule?.metadata?.nextInstallmentId ||
    schedule?.installmentId ||
    ""
  ).trim();
}

export function ScheduleOrchestrationStatusCard({ loading, schedule, scheduleId, onRefresh, onCancel }) {
  const [skipLoading, setSkipLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [localError, setLocalError] = useState("");

  const rawStatusKey = useMemo(() => getStatusKey(schedule), [schedule]);
  const challengeCategory = useMemo(() => classify(rawStatusKey), [rawStatusKey]);
  const hasChallenge = useMemo(() => isChallenge(rawStatusKey), [rawStatusKey]);

  const nextRetryAt = useMemo(() => {
    return schedule?.metadata?.nextRetryAt || schedule?.nextRetryAt || schedule?.nextDonation?.date || null;
  }, [schedule]);

  const failCount = useMemo(() => {
    return Number(schedule?.metadata?.failCount ?? schedule?.failCount ?? schedule?.retryCount ?? 0);
  }, [schedule]);

  const tripReason = useMemo(() => {
    return String(
      schedule?.metadata?.tripReason ??
      schedule?.tripReason ??
      schedule?.lastFailureReason ??
      schedule?.failureReason ??
      ""
    ).trim();
  }, [schedule]);

  const failureClass = useMemo(() => classifyBankFailure(tripReason), [tripReason]);

  const circuitMode = useMemo(() => {
    return String(schedule?.metadata?.circuitMode ?? schedule?.circuitMode ?? "TRACKING").toUpperCase();
  }, [schedule]);

  const installmentId = useMemo(() => buildInstallmentId(schedule), [schedule]);

  const retryHref = useMemo(() => {
    const base = `/dashboard/installments/actions/${encodeURIComponent(String(scheduleId || ""))}`;
    const params = new URLSearchParams();
    if (installmentId) params.set("installmentId", installmentId);
    if (challengeCategory === "permanently_failed_max_retries" || challengeCategory === "retriable_but_waiting_donor_action") {
      params.set("paymentMode", "schedule_update");
    } else if (challengeCategory === "pending_retry_scheduled") {
      params.set("paymentMode", "installment_retry");
    } else {
      params.set("paymentMode", "one_time_retry");
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [scheduleId, installmentId, challengeCategory]);

  const handleSkip = async () => {
    if (skipLoading) return;
    setSkipLoading(true);
    setLocalError("");
    try {
      await new Promise((r) => setTimeout(r, 600));
      onRefresh?.();
    } catch (e) {
      setLocalError(e?.message || "Failed to skip retry.");
    } finally {
      setSkipLoading(false);
    }
  };

  const handleCancelConfirm = async (reason) => {
    if (!scheduleId || cancelLoading) return;
    setCancelLoading(true);
    setLocalError("");
    try {
      await cancelUserSchedule(scheduleId, String(reason || "").trim() || "Donor requested cancel");
      setCancelOpen(false);
      onCancel?.();
      onRefresh?.();
    } catch (e) {
      setLocalError(e?.message || "Failed to cancel schedule.");
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-3">
          <Skeleton className="h-6 w-1/2 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (!hasChallenge) return null;

  const needsNewCard = failureClass === "non_retriable" || challengeCategory === "retriable_but_waiting_donor_action" || challengeCategory === "permanently_failed_max_retries";

  return (
    <Card className="border-amber-200 bg-amber-50/40">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-amber-900">Orchestration Status</CardTitle>
          <OrchestrationStatusBadge type="challenge" value={challengeCategory} />
        </div>
        <p className="text-xs text-amber-700">
          This installment is in a challenge state and may require your input.
        </p>
        <CardAction>
          <OrchestrationStatusBadge type="circuit" value={circuitMode} />
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-amber-200 bg-card p-3.5">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">Next Retry</p>
            {nextRetryAt ? (
              <CountdownTimer expiresAt={nextRetryAt} size="sm" />
            ) : (
              <Badge variant="secondary">Not scheduled</Badge>
            )}
          </div>
          <div className="rounded-lg border border-amber-200 bg-card p-3.5">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">Fail Count</p>
            <p className="text-xl font-bold text-amber-700">
              {failCount}
              <span className="ml-1 text-xs font-semibold text-muted-foreground">/ 3</span>
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-card p-3.5">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">Circuit Status</p>
            <OrchestrationStatusBadge type="circuit" value={circuitMode} />
          </div>
        </div>

        {tripReason ? (
          <Alert variant="destructive">
            <AlertDescription>
              <p className="font-semibold">Last failure</p>
              <p className="mt-0.5">{getUserFacingErrorMessage(tripReason, tripReason)}</p>
              {failureClass !== "unknown" ? (
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold">
                    Classification: {failureClass === "non_retriable" ? "Non-retriable" : failureClass === "retriable_temporary" ? "Temporary / Retriable" : "Unknown"}
                  </span>
                  {needsNewCard ? (
                    <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                      UPDATE PAYMENT METHOD
                    </Badge>
                  ) : null}
                </p>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}

        {localError ? (
          <Alert variant="destructive">
            <AlertDescription>{localError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link
            href={retryHref}
            className={buttonVariants({ className: "min-w-[140px] flex-1 bg-[#EA3335] text-white hover:bg-[#C52B2D]" })}
          >
            <RefreshCw />
            {needsNewCard ? "Update Payment Method" : "Retry Now"}
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={handleSkip}
            disabled={skipLoading}
            className="min-w-[140px] flex-1 border-amber-300 text-amber-700 hover:bg-amber-50"
          >
            {skipLoading ? <Loader2 className="animate-spin" /> : <SkipForward />}
            {skipLoading ? "Processing…" : "Skip This Retry"}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => setCancelOpen(true)}
            disabled={cancelLoading}
            className="min-w-[140px] flex-1"
          >
            <Trash2 />
            Cancel Schedule
          </Button>
        </div>
      </CardContent>

      <ScheduleActionModal
        mode="cancel"
        open={cancelOpen}
        onClose={() => { if (!cancelLoading) setCancelOpen(false); }}
        onConfirm={handleCancelConfirm}
        loading={cancelLoading}
        error={localError}
      />
    </Card>
  );
}

export default ScheduleOrchestrationStatusCard;
