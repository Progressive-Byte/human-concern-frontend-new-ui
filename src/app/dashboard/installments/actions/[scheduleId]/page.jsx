"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";
import CountdownTimer from "@/components/common/CountdownTimer";
import UnifiedChallengeDispatcher, {
  saveUnifiedChallengeToSession,
  clearUnifiedChallengeSession,
} from "@/components/payment/UnifiedChallengeDispatcher";
import StripeCheckoutForm from "@/app/donate/steps/StepComponents/Step4components/StripeCheckoutForm";
import { DonationProvider } from "@/context/DonationContext";
import {
  getUserScheduleById,
  getUserInstallmentAction,
  syncUserInstallment,
  getUserDashboard,
} from "@/services/donationService";
import { apiRequest } from "@/services/api";
import { formatCurrency } from "@/utils/helpers";
import { classifyBankFailure, getUserFacingErrorMessage } from "@/utils/errorMaps";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CHALLENGE_STATUSES = [
  "requires_action",
  "pending_retry_scheduled",
  "retriable_but_waiting_donor_action",
  "permanently_failed_max_retries",
  "pending_bank_transfer_manual_match",
];

function getStatusKey(s) {
  if (!s) return "";
  const explicit = String(s?.status?.key || s?.statusKey || s?.orchestrationStatus || "").trim().toLowerCase();
  if (explicit) return explicit;
  const meta = String(s?.metadata?.orchestrationStatus || s?.metadata?.challengeStatus || "").trim().toLowerCase();
  if (meta) return meta;
  const label = String(s?.status?.label || s?.status || "").trim().toLowerCase().replace(/\s+/g, "_");
  return label;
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

function resolvePaymentMode(statusKey) {
  const k = String(statusKey || "").trim().toLowerCase();
  if (k.includes("permanently_failed") || k.includes("retriable_but_waiting")) return "schedule_update";
  if (k.includes("pending_retry")) return "installment_retry";
  return "one_time_retry";
}

function formatDate(v) {
  if (!v) return "";
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch { return ""; }
}

function formatShortDate(v) {
  if (!v) return "";
  try {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return ""; }
}

let stripePromise = null;
async function getStripe() {
  if (stripePromise) return stripePromise;
  const res = await apiRequest("payment/settings");
  const raw = res?.data?.gateways ?? res?.gateways ?? {};
  const gateway = Object.values(raw).find((g) => g?.provider === "stripe");
  const key = gateway?.publishableKey ?? null;
  if (!key) throw new Error("Stripe is not configured.");
  stripePromise = loadStripe(key);
  return stripePromise;
}

async function pollSync(installmentId, setSyncStatus, onDone, attemptsLeft = 10) {
  try {
    const res = await syncUserInstallment(installmentId);
    const payload = res?.data?.data ?? res?.data ?? res ?? {};
    const status = String(payload?.status || payload?.installmentStatus || "").trim().toLowerCase();
    if (status && typeof setSyncStatus === "function") setSyncStatus(status);

    if (status === "processing" && attemptsLeft > 0) {
      await new Promise((r) => window.setTimeout(r, 3500));
      return pollSync(installmentId, setSyncStatus, onDone, attemptsLeft - 1);
    }
    if (status === "succeeded") {
      if (typeof onDone === "function") onDone();
    }
    return status || null;
  } catch {
    if (attemptsLeft > 0) {
      await new Promise((r) => window.setTimeout(r, 2000));
      return pollSync(installmentId, setSyncStatus, onDone, attemptsLeft - 1);
    }
    return null;
  }
}

const SingleInstallmentActionPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const scheduleId = String(params?.scheduleId || "").trim();
  const initialMode = String(searchParams?.get("paymentMode") || "").trim();
  const initialInstallmentId = String(searchParams?.get("installmentId") || "").trim();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [schedule, setSchedule] = useState(null);
  const [installmentId, setInstallmentId] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionData, setActionData] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [completed, setCompleted] = useState(false);

  const [stripeLoaded, setStripeLoaded] = useState(false);
  const [stripeError, setStripeError] = useState("");
  const [stripeObj, setStripeObj] = useState(null);

  useEffect(() => {
    if (!scheduleId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      setLoadError("");
      try {
        const res = await getUserScheduleById(scheduleId);
        if (!alive) return;
        const payload = res?.data?.data || res?.data || {};
        setSchedule(payload?.schedule || payload || {});
        const instId = initialInstallmentId || String(payload?.nextInstallmentId || payload?.schedule?.nextInstallmentId || payload?.schedule?.nextDonation?.installmentId || "");
        setInstallmentId(instId);
      } catch (e) {
        if (!alive) return;
        setSchedule(null);
        setLoadError(e?.message || "Failed to load schedule.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [scheduleId, initialInstallmentId]);

  useEffect(() => {
    if (!installmentId) {
      setActionLoading(false);
      setActionError("");
      setActionData(null);
      setSyncStatus(null);
      return;
    }
    let alive = true;
    (async () => {
      setActionLoading(true);
      setActionError("");
      setActionData(null);
      setSyncStatus(null);
      try {
        const res = await getUserInstallmentAction(installmentId);
        if (!alive) return;
        const payload = res?.data?.data ?? res?.data ?? res ?? {};
        const status = String(payload?.status || "").trim().toLowerCase();
        if (status) setSyncStatus(status);
        setActionData({
          clientSecret: payload?.clientSecret ?? null,
          paymentIntentId: payload?.paymentIntentId ?? null,
          setupIntentId: payload?.setupIntentId ?? null,
          amount: payload?.amount,
          currency: payload?.currency,
          dueDate: payload?.dueDate,
          title: payload?.title,
          challenge: payload?.challenge ?? payload?.unifiedChallenge ?? null,
        });

        if (payload?.challenge || payload?.unifiedChallenge) {
          saveUnifiedChallengeToSession(payload?.challenge || payload?.unifiedChallenge);
        }

        try {
          const s = await getStripe();
          if (alive) {
            setStripeObj(s);
            setStripeLoaded(true);
          }
        } catch (stripeErr) {
          if (alive) setStripeError(stripeErr?.message || "Stripe failed to load.");
        }
      } catch (e) {
        if (!alive) return;
        const msg = e?.message || "Failed to load payment details.";
        setActionError(msg);
        const lower = String(msg || "").toLowerCase();
        if (lower.includes("unauthorized") || lower.includes("unauthorised")) {
          const next = `${window.location.pathname}${window.location.search}`;
          router.push(`/user/login?redirect=${encodeURIComponent(next)}`);
        }
      } finally {
        if (!alive) return;
        setActionLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [installmentId, router]);

  const statusKey = useMemo(() => {
    const k = getStatusKey(schedule);
    if (k && CHALLENGE_STATUSES.some((c) => k.includes(c))) return classify(k);
    return classify(getStatusKey(actionData) || initialMode || "requires_action");
  }, [schedule, actionData, initialMode]);

  const paymentMode = useMemo(() => {
    if (initialMode) return initialMode;
    return resolvePaymentMode(statusKey);
  }, [initialMode, statusKey]);

  const isRecurring = paymentMode === "installment_retry" || paymentMode === "schedule_update";

  const amount = useMemo(() => {
    if (actionData && typeof actionData.amount === "number") return actionData.amount;
    const next = schedule?.nextDonation || {};
    return Number(next.amount ?? schedule?.installmentAmount ?? 0);
  }, [actionData, schedule]);

  const currency = useMemo(() => {
    return String(actionData?.currency || schedule?.currency || "USD");
  }, [actionData, schedule]);

  const failCount = Number(schedule?.metadata?.failCount ?? schedule?.failCount ?? 0);
  const tripReason = String(schedule?.metadata?.tripReason ?? schedule?.tripReason ?? schedule?.lastFailureReason ?? actionData?.lastFailureReason ?? "").trim();
  const failureClass = classifyBankFailure(tripReason);
  const nextRetryAt = schedule?.metadata?.nextRetryAt || schedule?.nextRetryAt || actionData?.dueDate || schedule?.nextDonation?.date || null;
  const circuitMode = String(schedule?.metadata?.circuitMode ?? schedule?.circuitMode ?? "TRACKING").toUpperCase();

  const paymentModeLabel = {
    one_time_retry: "Retry this payment once",
    installment_retry: "Retry the scheduled installment",
    schedule_update: "Update payment method & retry schedule",
  }[paymentMode] || "Retry payment";

  const handleSuccess = useCallback(() => {
    setCompleted(true);
    clearUnifiedChallengeSession();
    try { getUserDashboard(); } catch {}
    window.setTimeout(() => {
      router.push(`/dashboard/schedules/${encodeURIComponent(scheduleId)}`);
    }, 2500);
  }, [router, scheduleId]);

  const challenge = actionData?.challenge || null;

  const handleRetrySyncOnly = async () => {
    if (!installmentId) return;
    setActionLoading(true);
    setActionError("");
    try {
      const status = await pollSync(installmentId, setSyncStatus, handleSuccess, 6);
      if (status && status !== "succeeded" && status !== "processing") {
        setSyncStatus(status);
      }
    } catch (e) {
      setActionError(e?.message || "Retry sync failed.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <DonationProvider>
      <>
        <DashboardHeader title="Resolve Installment" subtitle={schedule?.title ? `For: ${schedule.title}` : "Complete required actions"} />

        <div className="flex-1 space-y-4 p-4 md:space-y-6 md:p-6">
          <Link
            href="/dashboard/installments/actions"
            className={buttonVariants({ variant: "link", size: "sm", className: "h-auto gap-1.5 px-0" })}
          >
            <ArrowLeft />
            Back to all actions
          </Link>

          {loadError ? (
            <Alert variant="destructive">
              <AlertDescription>{loadError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid grid-cols-1 items-start gap-4 md:gap-5 lg:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-4 md:space-y-5">
              <Card>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                          {loading ? "Loading installment…" : schedule?.title || "Installment Action"}
                        </h2>
                        <OrchestrationStatusBadge type="challenge" value={statusKey} />
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{paymentModeLabel}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-2xl font-semibold text-foreground">{formatCurrency(amount, currency)}</p>
                      {actionData?.dueDate ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">Due {formatShortDate(actionData.dueDate)}</p>
                      ) : null}
                    </div>
                  </div>

                  {nextRetryAt && !completed ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5">
                      <span className="text-xs font-medium text-amber-700">Next automatic retry</span>
                      <CountdownTimer expiresAt={nextRetryAt} size="sm" />
                    </div>
                  ) : null}

                  {tripReason ? (
                    <Alert variant="destructive">
                      <AlertDescription>
                        <p className="font-semibold">Last failure reason</p>
                        <p className="mt-0.5">{getUserFacingErrorMessage(tripReason, tripReason)}</p>
                        {failCount > 0 ? (
                          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                            <span>Attempt {failCount} of 3</span>
                            {failureClass === "non_retriable" ? (
                              <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                                Payment method update required
                              </Badge>
                            ) : null}
                          </p>
                        ) : null}
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  {actionError ? (
                    <Alert variant="destructive">
                      <AlertDescription>{actionError}</AlertDescription>
                    </Alert>
                  ) : null}

                  {stripeError ? (
                    <Alert variant="destructive">
                      <AlertDescription>{stripeError}</AlertDescription>
                    </Alert>
                  ) : null}

                  {completed ? (
                    <Alert className="border-emerald-200 bg-emerald-50 text-emerald-700">
                      <CheckCircle2 />
                      <AlertTitle>Payment successful</AlertTitle>
                      <AlertDescription className="text-emerald-700">Redirecting to schedule details…</AlertDescription>
                    </Alert>
                  ) : actionLoading && !stripeLoaded ? (
                    <div className="space-y-3">
                      <Skeleton className="h-14 w-full rounded-lg" />
                      <Skeleton className="h-12 w-full rounded-lg" />
                      <Skeleton className="h-12 w-full rounded-lg" />
                    </div>
                  ) : stripeLoaded && stripeObj ? (
                    <div>
                      <UnifiedChallengeDispatcher challenge={challenge} provider="stripe">
                        <Elements stripe={stripeObj} options={actionData?.clientSecret ? { clientSecret: actionData.clientSecret } : undefined}>
                          <div className="space-y-4">
                            <StripeCheckoutForm grandTotal={amount} currency={currency} isRecurring={isRecurring} />
                            <Button
                              type="button"
                              variant="outline"
                              className="w-full"
                              onClick={handleRetrySyncOnly}
                              disabled={actionLoading}
                            >
                              {actionLoading ? <Loader2 className="animate-spin" /> : null}
                              {actionLoading ? "Checking status…" : "I've already completed this — check status"}
                            </Button>
                          </div>
                        </Elements>
                      </UnifiedChallengeDispatcher>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {loading ? (
                        <div className="space-y-3">
                          <Skeleton className="h-14 w-full rounded-lg" />
                          <Skeleton className="h-14 w-full rounded-lg" />
                        </div>
                      ) : (
                        <Button type="button" className="w-full" onClick={handleRetrySyncOnly}>
                          Retry payment
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {syncStatus ? (
                <Card>
                  <CardContent className="flex items-center justify-between gap-3 py-3">
                    <p className="text-xs text-muted-foreground">
                      Installment status:&nbsp;
                      <span className="font-semibold text-foreground">{syncStatus}</span>
                    </p>
                    <Link
                      href={`/dashboard/schedules/${encodeURIComponent(scheduleId)}`}
                      className={buttonVariants({ variant: "link", size: "sm", className: "h-auto px-0" })}
                    >
                      View schedule
                    </Link>
                  </CardContent>
                </Card>
              ) : null}
            </div>

            <div className="w-full space-y-3">
              <Card>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border bg-muted/50 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Installment Amount</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(amount, currency)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {isRecurring ? "Recurring schedule retry" : "One-time retry"}
                    </p>
                  </div>

                  <div className="space-y-3 text-sm">
                    {schedule?.frequencyLabel ? (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Frequency</span>
                        <span className="font-medium text-foreground">{schedule.frequencyLabel}</span>
                      </div>
                    ) : null}
                    {schedule?.startedAt ? (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Started</span>
                        <span className="font-medium text-foreground">{formatDate(schedule.startedAt)}</span>
                      </div>
                    ) : null}
                    {schedule?.totalDonated != null ? (
                      <div className="flex items-center justify-between border-t pt-3">
                        <span className="text-muted-foreground">Total donated so far</span>
                        <span className="font-medium text-foreground">{formatCurrency(Number(schedule.totalDonated || 0), currency)}</span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between border-t pt-3">
                      <span className="text-muted-foreground">Payment mode</span>
                      <Badge variant="secondary">{paymentMode}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Circuit</span>
                      <OrchestrationStatusBadge type="circuit" value={circuitMode} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex flex-col gap-2">
                <Link
                  href={`/dashboard/schedules/${encodeURIComponent(scheduleId)}`}
                  className={buttonVariants({ variant: "outline", className: "w-full" })}
                >
                  Open schedule details
                </Link>
                <Link
                  href="/dashboard/installments/actions"
                  className={buttonVariants({ variant: "secondary", className: "w-full" })}
                >
                  See all pending actions
                </Link>
              </div>
            </div>
          </div>
        </div>
      </>
    </DonationProvider>
  );
};

export default SingleInstallmentActionPage;
