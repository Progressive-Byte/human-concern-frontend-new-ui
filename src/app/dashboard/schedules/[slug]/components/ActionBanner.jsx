"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/services/api";
import { syncUserInstallment } from "@/services/donationService";
import { formatCurrency } from "@/utils/helpers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function formatShortDate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch { return ""; }
}

export function ActionBanner({
  installmentId,
  actionLoading,
  actionError,
  setActionError,
  actionData,
  syncStatus,
  setSyncStatus,
  currency,
  onDismiss,
  onRefresh,
}) {
  const [busy, setBusy] = useState(false);

  const getStripePublishableKey = async () => {
    const res = await apiRequest("payment/settings");
    const raw = res?.data?.gateways ?? res?.gateways ?? {};
    const gateway = Object.values(raw).find((g) => g?.provider === "stripe");
    const key = gateway?.publishableKey ?? null;
    if (!key) throw new Error("Stripe is not configured.");
    return key;
  };

  const pollSync = async ({ attemptsLeft }) => {
    const res = await syncUserInstallment(installmentId);
    const payload = res?.data?.data ?? res?.data ?? res ?? {};
    const status = String(payload?.status || payload?.installmentStatus || "").trim().toLowerCase();
    if (status) setSyncStatus(status);

    if (status === "processing" && attemptsLeft > 0) {
      await new Promise((r) => window.setTimeout(r, 3500));
      return pollSync({ attemptsLeft: attemptsLeft - 1 });
    }
    if (status === "succeeded") {
      onRefresh();
      onDismiss();
    }
    return status || null;
  };

  const handleCompleteVerification = async () => {
    if (!installmentId) return;
    setBusy(true);
    setActionError("");
    try {
      const clientSecret = actionData?.clientSecret;
      if (!clientSecret) throw new Error("Missing Stripe client secret.");
      const publishableKey = await getStripePublishableKey();
      const stripe = await loadStripe(publishableKey);
      if (!stripe) throw new Error("Stripe failed to load.");
      const result = await stripe.confirmCardPayment(clientSecret);
      if (result?.error?.message) setActionError(result.error.message);
      await pollSync({ attemptsLeft: 10 });
    } catch (e) {
      setActionError(e?.message || "Verification failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Action required to complete your payment</CardTitle>
        <CardDescription>Complete authentication to finish your scheduled installment.</CardDescription>
        <CardAction>
          <Button type="button" variant="outline" size="sm" onClick={onDismiss}>
            Dismiss
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {actionError ? (
          <Alert variant="destructive">
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        ) : null}

        {actionLoading ? (
          <Skeleton className="h-16 w-full rounded-lg" />
        ) : (
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">
                {typeof actionData?.amount === "number"
                  ? formatCurrency(actionData.amount, String(actionData?.currency || currency))
                  : "—"}
                <span className="font-medium text-muted-foreground">
                  {actionData?.dueDate ? ` • Due ${formatShortDate(actionData.dueDate)}` : ""}
                </span>
              </div>
              <div className="mt-1 truncate text-xs text-muted-foreground">
                {actionData?.title ? String(actionData.title) : ""}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                disabled={busy || actionLoading}
                onClick={handleCompleteVerification}
                className="bg-[#EA3335] text-white hover:bg-[#C52B2D]"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                {busy ? "Processing…" : "Complete verification"}
              </Button>
              <Button type="button" variant="outline" disabled={busy || actionLoading} onClick={onRefresh}>
                Refresh
              </Button>
            </div>
          </div>
        )}

        {syncStatus ? (
          <p className="text-xs text-muted-foreground">
            Status: <span className="font-semibold text-foreground">{syncStatus}</span>
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
