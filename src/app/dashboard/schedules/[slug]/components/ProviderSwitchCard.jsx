"use client";

import { useEffect, useState } from "react";
import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/services/api";
import { postFinalizeSplit, startSchedulePaymentMethodSwitch } from "@/services/donationService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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

function fallbackAlternate(currentProvider) {
  const p = String(currentProvider || "").toLowerCase();
  if (p === "paypal") return "stripe";
  if (p === "stripe") return "paypal";
  return "";
}

function StripeVaultForm({ clientSecret, authChallengeId, frontendReturnPayloadId, onDone, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!stripe || !elements) return;
    setSubmitting(true);
    onError("");
    try {
      const card = elements.getElement(CardElement);
      const result = await stripe.confirmCardSetup(clientSecret, {
        payment_method: { card },
      });
      if (result?.error) {
        onError(result.error.message || "Card could not be saved.");
        return;
      }
      // Finalize the vault_setup challenge so the backend switches the schedule.
      if (authChallengeId) {
        await postFinalizeSplit({
          authChallengeId,
          frontendReturnPayloadId: frontendReturnPayloadId || undefined,
          donorReturnParams: {},
        });
      }
      onDone();
    } catch (e) {
      onError(e?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-lg border px-3.5 py-3">
        <CardElement options={{ hidePostalCode: true }} />
      </div>
      <Button
        type="button"
        onClick={handleConfirm}
        disabled={submitting || !stripe}
        className="w-full bg-[#EA3335] text-white hover:bg-[#C52B2D]"
      >
        {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
        {submitting ? "Saving card…" : "Save card & continue"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Your future scheduled donations will be charged to this card.
      </p>
    </div>
  );
}

export function ProviderSwitchCard({ scheduleId, currentProvider, alternateProvider, onDone }) {
  const target = alternateProvider || fallbackAlternate(currentProvider);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [stripeObj, setStripeObj] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (challenge?.interactionType !== "modal_client_secret" && !challenge?.clientSecret) return;
    let alive = true;
    (async () => {
      try {
        const s = await getStripe();
        if (alive) setStripeObj(s);
      } catch (e) {
        if (alive) setError(e?.message || "Stripe failed to load.");
      }
    })();
    return () => { alive = false; };
  }, [open, challenge]);

  const handleStart = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await startSchedulePaymentMethodSwitch(scheduleId, target);
      const payload = res?.data?.data ?? res?.data ?? res ?? {};
      if (payload?.redirectUrl) {
        window.location.href = String(payload.redirectUrl);
        return;
      }
      if (!payload?.clientSecret) {
        setError("We couldn't start the payment method update.");
        return;
      }
      setChallenge(payload);
      setOpen(true);
    } catch (e) {
      setError(e?.message || "Could not start the payment method update.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-[#EA3335]/40">
      <CardHeader>
        <CardTitle>Action needed: payment provider unavailable</CardTitle>
        <CardDescription>
          {currentProvider
            ? `${String(currentProvider)} is currently unavailable, so this schedule can't be charged. Add ${target} to keep your donations going.`
            : "Your payment provider is currently unavailable. Add another payment method to keep your donations going."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {!challenge ? (
          <Button type="button" variant="outline" onClick={handleStart} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : null}
            {loading ? "Starting…" : `Add ${target} & continue`}
          </Button>
        ) : null}

        {challenge?.clientSecret && stripeObj ? (
          <Elements stripe={stripeObj}>
            <StripeVaultForm
              clientSecret={challenge.clientSecret}
              authChallengeId={challenge.authChallengeId}
              frontendReturnPayloadId={challenge.frontendReturnPayloadId}
              onDone={() => { setChallenge(null); setOpen(false); onDone?.(); }}
              onError={setError}
            />
          </Elements>
        ) : null}

        {loading || (challenge && !stripeObj) ? (
          <p className="text-xs text-muted-foreground">Preparing secure form…</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default ProviderSwitchCard;
