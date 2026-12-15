"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";
import { getUserSchedules } from "@/services/donationService";
import { formatCurrency } from "@/utils/helpers";
import { classifyBankFailure } from "@/utils/errorMaps";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const CHALLENGE_STATUSES = [
  "requires_action",
  "pending_retry_scheduled",
  "retriable_but_waiting_donor_action",
  "permanently_failed_max_retries",
  "pending_bank_transfer_manual_match",
];

function getScheduleStatusKey(s) {
  if (!s) return "";
  const explicit = String(s?.status?.key || s?.statusKey || s?.orchestrationStatus || "").trim().toLowerCase();
  if (explicit) return explicit;
  const meta = String(s?.metadata?.orchestrationStatus || s?.metadata?.challengeStatus || "").trim().toLowerCase();
  if (meta) return meta;
  const label = String(s?.status?.label || s?.status || "").trim().toLowerCase().replace(/\s+/g, "_");
  return label;
}

function isChallengeStatus(key) {
  const k = String(key || "").trim().toLowerCase();
  return CHALLENGE_STATUSES.some((c) => k.includes(c));
}

function classify(key) {
  const k = String(key || "").trim().toLowerCase();
  if (k.includes("requires_action")) return "requires_action";
  if (k.includes("pending_retry")) return "pending_retry_scheduled";
  if (k.includes("retriable_but_waiting") || k.includes("waiting_donor")) return "retriable_but_waiting_donor_action";
  if (k.includes("permanently_failed") || k.includes("max_retries")) return "permanently_failed_max_retries";
  if (k.includes("bank_transfer") || k.includes("manual_match")) return "pending_bank_transfer_manual_match";
  return "requires_action";
}

function formatShortDate(v) {
  if (!v) return "";
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return ""; }
}

const InstallmentActionsListPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);
  const [retryingId, setRetryingId] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getUserSchedules({ page: "1", limit: "100", q: "" });
        if (!alive) return;
        const data = res?.data?.data || res?.data || {};
        setItems(Array.isArray(data?.items) ? data.items : []);
      } catch (e) {
        if (!alive) return;
        setItems([]);
        setError(e?.message || "Failed to load installments.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const installments = useMemo(() => {
    return (Array.isArray(items) ? items : [])
      .map((s, idx) => {
        const statusKey = getScheduleStatusKey(s);
        if (!isChallengeStatus(statusKey)) return null;
        const category = classify(statusKey);
        const scheduleId = String(s?.scheduleId || s?.donationId || s?.slug || s?.id || idx);
        const title = String(s?.title || "").trim() || "Scheduled Installment";
        const nextDonation = s?.nextDonation || {};
        const nextAmount = Number(nextDonation?.amount ?? s?.installmentAmount ?? 0);
        const currency = String(s?.currency || nextDonation?.currency || "USD");
        const nextDateRaw = nextDonation?.date || s?.metadata?.nextRetryAt || s?.nextRetryAt;
        const nextDate = formatShortDate(nextDateRaw);
        const failCount = Number(s?.metadata?.failCount ?? s?.failCount ?? s?.retryCount ?? 0);
        const tripReason = String(s?.metadata?.tripReason ?? s?.tripReason ?? s?.lastFailureReason ?? "").trim();
        const failureClass = classifyBankFailure(tripReason);
        const nextRetryAt = s?.metadata?.nextRetryAt || s?.nextRetryAt || nextDonation?.date || null;
        return {
          scheduleId,
          title,
          statusKey: category,
          amount: nextAmount,
          currency,
          nextDate,
          failCount,
          tripReason,
          failureClass,
          nextRetryAt,
        };
      })
      .filter(Boolean);
  }, [items]);

  const counts = useMemo(() => {
    const c = { total: 0, requires_action: 0, pending_retry_scheduled: 0, retriable_but_waiting_donor_action: 0, permanently_failed_max_retries: 0, pending_bank_transfer_manual_match: 0 };
    installments.forEach((it) => {
      c.total += 1;
      if (c[it.statusKey] !== undefined) c[it.statusKey] += 1;
    });
    return c;
  }, [installments]);

  const handleRetry = (scheduleId, e) => {
    if (e) e.stopPropagation();
    if (!scheduleId || retryingId) return;
    setRetryingId(scheduleId);
    router.push(`/dashboard/installments/actions/${encodeURIComponent(scheduleId)}`);
  };

  return (
    <>
      <DashboardHeader title="Installment Actions" subtitle="Review and resolve payment actions for your recurring donations" />

      <div className="flex-1 space-y-4 p-4 md:space-y-6 md:p-6">
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "link", size: "sm", className: "h-auto gap-1.5 px-0" })}
        >
          Back to Dashboard
          <ArrowRight />
        </Link>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {[
            { key: "requires_action", label: "Action Required" },
            { key: "pending_retry_scheduled", label: "Retrying Soon" },
            { key: "retriable_but_waiting_donor_action", label: "Needs Card Update" },
            { key: "permanently_failed_max_retries", label: "Max Retries" },
            { key: "pending_bank_transfer_manual_match", label: "Bank Transfer" },
          ].map((c) => (
            <Card key={c.key}>
              <CardContent>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label}</p>
                <p className="mt-1 text-2xl font-semibold text-foreground">{counts[c.key] || 0}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))
        ) : installments.length === 0 ? (
          <Card>
            <CardContent>
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No pending actions</EmptyTitle>
                  <EmptyDescription>All your installments are up to date. Great job!</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Link href="/dashboard/schedules" className={buttonVariants({ size: "sm" })}>
                    View My Schedules
                    <ArrowRight />
                  </Link>
                </EmptyContent>
              </Empty>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {installments.map((it) => (
              <Card key={it.scheduleId} className="transition-shadow hover:shadow-sm">
                <CardContent>
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground md:text-base">{it.title}</h3>
                        <OrchestrationStatusBadge type="challenge" value={it.statusKey} />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Amount:&nbsp;
                          <span className="font-semibold text-foreground">{formatCurrency(it.amount, it.currency)}</span>
                        </span>
                        {it.nextDate ? (
                          <span>
                            Next:&nbsp;
                            <span className="font-semibold text-foreground">{it.nextDate}</span>
                          </span>
                        ) : null}
                        {it.failCount > 0 ? (
                          <span>
                            Retries:&nbsp;
                            <span className="font-semibold text-amber-700">{it.failCount}/3</span>
                          </span>
                        ) : null}
                      </div>
                      {it.tripReason ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Last failure:</span>
                          <span>{it.tripReason}</span>
                          {it.failureClass === "non_retriable" ? (
                            <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                              Needs new card
                            </Badge>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/dashboard/schedules/${encodeURIComponent(it.scheduleId)}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Details
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        onClick={(e) => handleRetry(it.scheduleId, e)}
                        disabled={retryingId !== null}
                      >
                        {retryingId === it.scheduleId ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <RefreshCw />
                        )}
                        Retry Payment
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default InstallmentActionsListPage;
