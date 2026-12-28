"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStripe, useElements, PaymentElement } from "@stripe/react-stripe-js";
import { useRouter } from "next/navigation";
import { useDonation } from "@/context/DonationContext";
import { NoticeIcon } from "@/components/common/SvgIcon";
import { apiRequest } from "@/services/api";
import { verifyStripeOneTimePayment } from "@/services/donationService";
import UnifiedChallengeDispatcher, {
  loadUnifiedChallengeFromSession,
  clearUnifiedChallengeSession,
} from "@/components/payment/UnifiedChallengeDispatcher";

const CURRENCY_SYMBOLS = { USD: "$", GBP: "£", EUR: "€", CAD: "CA$" };

function readSessionChallengeIds() {
  try {
    const challenge = loadUnifiedChallengeFromSession();
    return {
      authChallengeId: challenge?.authChallengeId ?? sessionStorage.getItem("hc_auth_challenge_id") ?? null,
      frontendReturnPayloadId:
        challenge?.frontendReturnPayloadId ??
        sessionStorage.getItem("hc_frontend_return_payload_id") ??
        null,
    };
  } catch {
    return { authChallengeId: null, frontendReturnPayloadId: null };
  }
}

const StripeCheckoutForm = ({ grandTotal, currency, isRecurring, actionSlot }) => {
  const stripe   = useStripe();
  const elements = useElements();
  const router   = useRouter();
  const { data, update } = useDonation();

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const [challengeExpired, setChallengeExpired] = useState(false);
  /* The card is saved once. A failed first payment must not repeat the SetupIntent. */
  const setupSavedRef = useRef(false);
  const setupIntentIdRef = useRef("");
  const verifyOnLoadRef = useRef(false);

  useEffect(() => {
    if (verifyOnLoadRef.current || isRecurring) return;
    const paymentIntentId = String(data.payment?.paymentIntentId || "").trim();
    const donationId = String(data.donationId || data.finalizedDonationId || "").trim();
    if (!paymentIntentId) return;
    verifyOnLoadRef.current = true;

    (async () => {
      try {
        const res = await verifyStripeOneTimePayment({ paymentIntentId, donationId });
        const info = res?.data ?? res ?? {};
        if (String(info.status || "").toLowerCase() === "succeeded") {
          const resolvedId = info.donationId || donationId || null;
          if (resolvedId) {
            update({ finalizedDonationId: resolvedId, donationId: resolvedId });
          }
          try {
            sessionStorage.setItem("hc_donation_done", "1");
          } catch {}
          router.replace(`/donate/thank-you?payment_intent=${encodeURIComponent(paymentIntentId)}`);
        }
      } catch (_e) {
        /* Keep the pay form usable; Thank You verification also retries. */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sym = CURRENCY_SYMBOLS[currency] ?? "$";

  const finalizeSplitDonation = useCallback(async ({
    setupIntentId,
    authChallengeId,
    frontendReturnPayloadId,
    idempotencyKey,
  }) => {
    const body = {
      setupIntentId,
      paymentProvider: data.payment?.provider ?? data.paymentMethod ?? "stripe",
      ...(data.donationId && { donationId: data.donationId }),
      ...(data.pendingSessionId && { pendingSessionId: data.pendingSessionId }),
      ...(authChallengeId && { authChallengeId }),
      ...(frontendReturnPayloadId && { frontendReturnPayloadId }),
    };
    const opts = { method: "POST", body: JSON.stringify(body) };
    if (idempotencyKey) opts.idempotencyKey = idempotencyKey;

    try {
      const res = await apiRequest("donations/finalize", opts);
      const finalizedId = res?.data?.donationId ?? res?.donationId ?? data.donationId ?? null;
      if (finalizedId) update({ finalizedDonationId: finalizedId });
      return res;
    } catch (err) {
      const status = Number(err?.statusCode ?? 0);
      if (status === 404 || status === 405 || status === 400) {
        return { legacyFallback: true, err };
      }
      throw err;
    }
  }, [data.donationId, data.pendingSessionId, data.payment, data.paymentMethod, update]);

  const finalizeOneTimeDonation = useCallback(async ({
    paymentIntentId,
    authChallengeId,
    frontendReturnPayloadId,
    idempotencyKey,
  }) => {
    const body = {
      paymentMode: "one_time",
      ...(paymentIntentId && { paymentIntentId }),
      paymentProvider: data.payment?.provider ?? data.paymentMethod ?? "stripe",
      ...(data.donationId && { donationId: data.donationId }),
      ...(data.pendingSessionId && { pendingSessionId: data.pendingSessionId }),
      ...(authChallengeId && { authChallengeId }),
      ...(frontendReturnPayloadId && { frontendReturnPayloadId }),
    };
    const opts = { method: "POST", body: JSON.stringify(body) };
    if (idempotencyKey) opts.idempotencyKey = idempotencyKey;

    try {
      const res = await apiRequest("donations/finalize-onetime", opts);
      const finalizedId = res?.data?.donationId ?? res?.donationId ?? data.donationId ?? null;
      if (finalizedId) update({ finalizedDonationId: finalizedId });
      return res;
    } catch (err) {
      const status = Number(err?.statusCode ?? 0);
      if (status === 404 || status === 405) {
        try {
          const fallbackOpts = { method: "POST", body: JSON.stringify(body) };
          if (idempotencyKey) fallbackOpts.idempotencyKey = idempotencyKey;
          const fallback = await apiRequest("donations/finalize", fallbackOpts);
          return { legacyFallback: true, fallback };
        } catch (fallbackErr) {
          const fs2 = Number(fallbackErr?.statusCode ?? 0);
          if (fs2 === 404 || fs2 === 405 || fs2 === 400) {
            return { legacyFallback: true, err: fallbackErr };
          }
          throw fallbackErr;
        }
      }
      if (status === 400) {
        return { legacyFallback: true, err };
      }
      throw err;
    }
  }, [data.donationId, data.pendingSessionId, data.payment, data.paymentMethod, update]);

  const createFirstPayment = useCallback(async ({ setupIntentId }) => {
    const body = {
      setupIntentId,
      ...(data.pendingSessionId && { pendingSessionId: data.pendingSessionId }),
    };

    const res = await apiRequest("donations/first-payment", {
      method: "POST",
      body: JSON.stringify(body),
    });

    const payload = res?.data ?? res ?? {};
    const clientSecret = String(payload.clientSecret || payload?.data?.clientSecret || "");
    const donationId = String(payload.donationId || payload?.data?.donationId || "");

    if (!clientSecret) {
      throw new Error(payload.message || "The first payment could not be started.");
    }

    return { clientSecret, donationId };
  }, [data.pendingSessionId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setError(submitError.message);
        setLoading(false);
        return;
      }

      const challengeIds = readSessionChallengeIds();
      const idempotencyKey = data.idempotencyKey ?? "";

      if (isRecurring) {
        let setupIntentId = setupIntentIdRef.current || String(data.setupIntentId || "");

        if (!setupSavedRef.current) {
          const { error: setupError, setupIntent } = await stripe.confirmSetup({
            elements,
            confirmParams: {
              return_url: `${window.location.origin}/donate/thank-you`,
            },
            redirect: "if_required",
          });

          if (setupError) {
            setError(setupError.message);
            setLoading(false);
            return;
          }

          if (setupIntent?.status !== "succeeded") {
            setError("The card could not be saved. Please check your card and try again.");
            setLoading(false);
            return;
          }

          setupIntentId = setupIntent.id ?? "";
          setupSavedRef.current = true;
          setupIntentIdRef.current = setupIntentId;
          update({ setupIntentId: setupIntentId || null });
        }

        if (!setupIntentId) {
          setError("The monthly donation could not be set up. Please try again.");
          setLoading(false);
          return;
        }

        try {
          /*
            The first payment is taken now, on this step, so the bank can show 3DS.
            It is not an off-session charge from the webhook.
          */
          const first = await createFirstPayment({ setupIntentId });

          const firstResult = await stripe.confirmCardPayment(first.clientSecret);

          if (firstResult.error) {
            setError(firstResult.error.message || "The first payment could not be completed.");
            setLoading(false);
            return;
          }

          const firstStatus = firstResult.paymentIntent?.status;

          if (firstStatus !== "succeeded" && firstStatus !== "processing") {
            setError("The first payment was not completed. Please check your card and try again.");
            setLoading(false);
            return;
          }

          if (first.donationId) {
            update({ finalizedDonationId: first.donationId, donationId: first.donationId });
          }

          try {
            await finalizeSplitDonation({
              setupIntentId,
              authChallengeId: challengeIds.authChallengeId,
              frontendReturnPayloadId: challengeIds.frontendReturnPayloadId,
              idempotencyKey,
            });
          } catch (finalizeErr) {
            console.warn("Finalize call failed, continuing to thank-you screen:", finalizeErr);
          } finally {
            clearUnifiedChallengeSession();
          }

          sessionStorage.setItem("hc_donation_done", "1");
          router.push("/donate/thank-you");
        } catch (firstErr) {
          setError(firstErr?.message || "The first payment could not be completed.");
          setLoading(false);
        }
        return;
      }

      const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/donate/thank-you`,
        },
        redirect: "if_required",
      });

      if (confirmError) {
        setError(confirmError.message);
        setLoading(false);
        return;
      }

      const paymentIntentId = paymentIntent?.id ?? "";
      const paymentStatus = paymentIntent?.status ?? "";

      if (paymentStatus === "succeeded" || paymentStatus === "processing") {
        if (paymentStatus === "succeeded" && paymentIntentId) {
          try {
            await finalizeOneTimeDonation({
              paymentIntentId,
              authChallengeId: challengeIds.authChallengeId,
              frontendReturnPayloadId: challengeIds.frontendReturnPayloadId,
              idempotencyKey,
            });
          } catch (finalizeErr) {
            console.warn("Finalize call failed; Thank You page will verify the payment:", finalizeErr);
          } finally {
            clearUnifiedChallengeSession();
          }
        }

        if (paymentIntentId) {
          router.push(`/donate/thank-you?payment_intent=${encodeURIComponent(paymentIntentId)}`);
        } else {
          router.push("/donate/thank-you");
        }
        return;
      }

      if (paymentStatus === "requires_payment_method" || paymentStatus === "requires_action" || paymentStatus === "canceled") {
        setError(
          paymentStatus === "requires_action"
            ? "Your card needs extra verification. Please try again."
            : "The payment was not completed. Please check your card and try again."
        );
        setLoading(false);
        return;
      }

      setError("The payment is not complete yet. Please wait a moment and try again.");
      setLoading(false);
    } catch (err) {
      setError(err?.message || "Network error. Please check your connection and try again.");
      setLoading(false);
    }
  };

  const handleChallengeDispatch = useCallback(() => {}, []);

  const handleChallengeExpire = useCallback(() => {
    setChallengeExpired(true);
    setError("Your security verification session has timed out. Please go back and re-submit your donation.");
    clearUnifiedChallengeSession();
  }, []);

  const payButton = (
    <button
      type="submit"
      /* Set explicitly so the button still submits the form when it is portalled out of it. */
      form="stripe-checkout-form"
      disabled={!stripe || loading || challengeExpired}
      className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#1A1A1A] hover:bg-[#333333] active:scale-95 text-white text-[15px] font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
    >
      {loading ? (
        <>
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span>{isRecurring ? "Setting up…" : "Processing…"}</span>
        </>
      ) : isRecurring ? (
        /*
          A short label. The first payment date and amount already sit above the button, so
          repeating them here only made the button harder to read.
        */
        "Set up recurring donation"
      ) : (
        `Pay ${sym}${(grandTotal ?? 0).toFixed(2)}`
      )}
    </button>
  );

  return (
    <UnifiedChallengeDispatcher
      challenge={data.unifiedChallenge ?? null}
      provider="stripe"
      onDispatch={handleChallengeDispatch}
      onExpire={handleChallengeExpire}
    >
      <form id="stripe-checkout-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/*
          "Card" layout, not "tabs": tabs render one tab per method, and Link is a method.
          Link also draws the "Optional — save my information" block with its own email and
          phone fields, which is why the card form looked cluttered. `wallets` is off too.
        */}
        <PaymentElement
          options={{
            layout: {
              type: "accordion",
              defaultCollapsed: false,
            },
            paymentMethodOrder: ["card"],
            wallets: { link: "never" },
          }}
        />

        {challengeExpired && (
          <p className="text-[13px] text-[#B45309] bg-[#FFF8E1] border border-[#FFE082] rounded-xl px-4 py-3">
            Your verification window expired. No charge was made — please return to the previous step and try again.
          </p>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription className="text-[13px]">{error}</AlertDescription>
          </Alert>
        )}

        {/*
          Desktop: the button and the "secured" note close the card, in normal flow.
          Phone: the same bar is portalled into the slot the page places *after* the total row,
          so the order matches every other step — summary row on top, action bar sticking last.
        */}
        <div className="hidden lg:block">
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#EBEBEB] bg-[#F9F9F9] px-4 py-3">
            <span className="shrink-0">{NoticeIcon}</span>
            <span className="text-[12px] leading-snug text-[#AEAEAE]">
              Your payment is secured with 256-bit SSL encryption
            </span>
          </div>
          <div className="mt-5">{payButton}</div>
        </div>

        {actionSlot
          ? createPortal(
              <div className="lg:hidden">
                <p className="mb-2 flex items-center justify-center gap-1.5 text-[11px] leading-none text-[#AEAEAE]">
                  <span className="shrink-0">{NoticeIcon}</span>
                  Your payment is secured with 256-bit SSL encryption
                </p>
                {payButton}
              </div>,
              actionSlot
            )
          : null}
      </form>
    </UnifiedChallengeDispatcher>
  );
};
export default StripeCheckoutForm;
