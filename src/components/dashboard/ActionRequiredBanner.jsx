"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

const CHALLENGE_STATUSES = [
  "requires_action",
  "pending_retry_scheduled",
  "retriable_but_waiting_donor_action",
  "permanently_failed_max_retries",
  "pending_bank_transfer_manual_match",
];

function getScheduleStatusKey(schedule) {
  if (!schedule) return "";
  const explicit = String(
    schedule?.status?.key || schedule?.statusKey || schedule?.orchestrationStatus || "",
  )
    .trim()
    .toLowerCase();
  if (explicit) return explicit;
  const metaStatus = String(
    schedule?.metadata?.orchestrationStatus || schedule?.metadata?.challengeStatus || "",
  )
    .trim()
    .toLowerCase();
  if (metaStatus) return metaStatus;
  return String(schedule?.status?.label || schedule?.status || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function isChallengeStatus(statusKey) {
  const key = String(statusKey || "").trim().toLowerCase();
  return CHALLENGE_STATUSES.some((c) => key.includes(c));
}

function classifyChallenge(statusKey) {
  const key = String(statusKey || "").trim().toLowerCase();
  if (key.includes("requires_action")) return "requires_action";
  if (key.includes("pending_retry")) return "pending_retry_scheduled";
  if (key.includes("retriable_but_waiting") || key.includes("waiting_donor")) {
    return "retriable_but_waiting_donor_action";
  }
  if (key.includes("permanently_failed") || key.includes("max_retries")) {
    return "permanently_failed_max_retries";
  }
  if (key.includes("bank_transfer") || key.includes("manual_match")) {
    return "pending_bank_transfer_manual_match";
  }
  return "requires_action";
}

const ActionRequiredBanner = ({ schedules = [] }) => {
  const { hasChallenges, counts, totalCount, firstChallengeScheduleId } = useMemo(() => {
    const list = Array.isArray(schedules) ? schedules : [];
    const counts = {
      requires_action: 0,
      pending_retry_scheduled: 0,
      retriable_but_waiting_donor_action: 0,
      permanently_failed_max_retries: 0,
      pending_bank_transfer_manual_match: 0,
    };
    let total = 0;
    let firstId = null;
    list.forEach((s) => {
      const statusKey = getScheduleStatusKey(s);
      if (isChallengeStatus(statusKey)) {
        const category = classifyChallenge(statusKey);
        counts[category] = (counts[category] || 0) + 1;
        total += 1;
        if (!firstId) {
          firstId = String(s?.donationId || s?.scheduleId || s?.slug || s?.id || "");
        }
      }
    });
    return {
      hasChallenges: total > 0,
      counts,
      totalCount: total,
      firstChallengeScheduleId: firstId,
    };
  }, [schedules]);

  if (!hasChallenges) return null;

  const categoriesWithCount = Object.entries(counts).filter(([, n]) => n > 0);

  const ctaHref = firstChallengeScheduleId
    ? `/dashboard/installments/actions/${encodeURIComponent(firstChallengeScheduleId)}`
    : "/dashboard/installments/actions";

  return (
    <Alert className="sticky top-0 z-30 flex flex-col gap-3 rounded-xl border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-900 md:flex-row md:items-center md:justify-between md:px-5 md:py-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
          <TriangleAlert className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTitle className="font-semibold text-amber-900">
              {totalCount} pending action{totalCount === 1 ? "" : "s"} require your attention
            </AlertTitle>
            <Badge variant="outline" className="border-amber-300 bg-amber-100 text-amber-800">
              ACTION REQUIRED
            </Badge>
          </div>
          <AlertDescription className="mt-1 text-amber-700">
            One or more scheduled donations need your input to continue processing.
          </AlertDescription>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {categoriesWithCount.map(([status, n]) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <OrchestrationStatusBadge type="challenge" value={status} />
                <span className="text-xs font-semibold text-amber-900">×{n}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/dashboard/installments/actions"
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "border-amber-300 bg-white/70 text-amber-900 hover:bg-white",
          })}
        >
          View all
        </Link>
        <Link
          href={ctaHref}
          className={buttonVariants({
            size: "sm",
            className: "bg-amber-700 text-white hover:bg-amber-800",
          })}
        >
          Complete Required Actions
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </Alert>
  );
};

export default ActionRequiredBanner;
