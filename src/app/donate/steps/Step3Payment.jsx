"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDonation } from "@/context/DonationContext";
import { useBranding } from "@/context/BrandingContext";
import { useStepNavigation } from "@/hooks/useStepNavigation";
import { apiRequest } from "@/services/api";
import { submitScheduleEditForm } from "@/services/donationService";
import { validateOverviewStep } from "@/utils/donationStepValidation";
import { computeDonationProgressFromStorage } from "@/utils/donationFormProgress";
import { resetIdempotencyKeyForChangedIntent } from "@/utils/idempotency";
import { getCurrencySymbol } from "@/utils/money";
import TurnstileBox from "@/components/common/TurnstileBox";
import { TURNSTILE_ENABLED } from "@/utils/turnstile";
import StepLayout from "./StepComponents/StepLayout";
import StepProgress from "./StepComponents/StepProgress";
import DonateFormHeader from "./StepComponents/DonateFormHeader";
import PaymentGatewaySelector from "./StepComponents/Step3components/PaymentGatewaySelector";
import DonationPreview from "./StepComponents/DonationPreview";
import SummarySheet from "./StepComponents/SummarySheet";
import OneTimeUpsell from "./StepComponents/Step3components/OneTimeUpsell";
import PaymentPanel from "./StepComponents/Step3components/PaymentPanel";
import { buildSubmitBody, buildEditPayload, normalizeNoteFields } from "./StepComponents/Step3components/buildSubmitBody";
import { parsePaymentResponse } from "./StepComponents/Step3components/parsePaymentResponse";
import { computeFirstPayment, resolveFirstInstallment } from "./StepComponents/firstPayment";

const Step3Payment = () => {
  const pathname = usePathname();
  const router = useRouter();
  const isPreview = pathname.startsWith("/admin/forms/preview");
  const { data, update } = useDonation();
  const { donationThemeStyle } = useBranding();
  const { handlePrev } = useStepNavigation();

  const isEditMode = useMemo(() => {
    try {
      return Boolean(JSON.parse(sessionStorage.getItem("hc_schedule_edit") || "{}").isEditMode);
    } catch { return false; }
  }, []);

  const campaignMeta = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem("campaignData") || "{}"); }
    catch { return {}; }
  }, []);

  const enableTipping = isPreview
    ? Boolean(campaignMeta.goalsDates?.enableTipping)
    : (campaignMeta.goalsDates?.enableTipping ?? true);
  const allowRecurring = campaignMeta.goalsDates?.allowRecurringDonations ?? true;
  const showOneTimeUpsell = campaignMeta.goalsDates?.showOneTimeUpsell ?? true;
  const paymentMethods = campaignMeta.goalsDates?.paymentMethods ?? [];

  const currency     = data.currency     ?? "USD";
  const amountTier   = data.amountTier   ?? 0;
  const paymentType  = data.paymentType  ?? "one-time";
  const numberOfDays = data.numberOfDays ?? 30;
  const isRecurring  = paymentType === "recurring";
  const isOneTime    = !isRecurring;
  const sym          = getCurrencySymbol(currency);

  const baseDonation = isRecurring
    ? (data.openEnded ? amountTier : (data.perDateTotal ?? amountTier * numberOfDays))
    : amountTier;

  const [phase, setPhase] = useState("review");
  // The slider lives in Step 1; its values are carried in the donation context.
  const tipPct = Number(data.tipPct ?? 0);
  const customTipAmount = data.customTipAmount ?? "";

  const [gatewayState, setGatewayStateInternal] = useState({
    gateway: isPreview ? "stripe" : (["stripe", "paypal"].includes(data.paymentMethod) ? data.paymentMethod : null),
    configurationId: data.gatewayConfigurationId ?? null,
    publishableKey: data.stripePublishableKey ?? null,
    clientId: data.paypalClientId ?? null,
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const setGatewayState = (next) => {
    const merged = typeof next === "function" ? next(gatewayState) : { ...gatewayState, ...(next || {}) };
    setGatewayStateInternal(merged);
    const provider = merged.gateway ?? merged.provider ?? null;
    const patch = { paymentMethod: provider };
    if (provider === "stripe") {
      if (merged.publishableKey) patch.stripePublishableKey = merged.publishableKey;
      if (merged.configurationId) patch.gatewayConfigurationId = merged.configurationId;
    } else if (provider === "paypal") {
      if (merged.clientId ?? merged.paypalConfig?.clientId) {
        patch.paypalClientId = merged.clientId ?? merged.paypalConfig?.clientId;
      }
      if (merged.configurationId) patch.gatewayConfigurationId = merged.configurationId;
    }
    update(patch);
  };

  const customTipParsed = customTipAmount !== "" ? Math.max(0, Number(customTipAmount) || 0) : null;

  const tipBasis = isRecurring
    ? resolveFirstInstallment({
        isRecurring,
        scheduleType: data.scheduleType,
        scheduleConfig: data.scheduleConfig,
        amountTier,
      }).base
    : amountTier;

  const tipAmount = enableTipping
    ? (customTipParsed !== null ? customTipParsed : Math.round((tipBasis * tipPct) / 100 * 100) / 100)
    : 0;

  const addOnsTotal = Number(data.addOnsTotal ?? 0);
  /*
    For a recurring plan the tip is charged with every payment, so the running total is the
    PER-PAYMENT figure ("what the next charge will be") rather than the whole commitment plus one
    tip. A one-time donation has a single charge, where both readings are the same.
  */
  const grandTotal = isRecurring
    ? Number((tipBasis + tipAmount).toFixed(2))
    : Number((baseDonation + addOnsTotal + tipAmount).toFixed(2));

  const { amount: firstPaymentAmount, date: firstPaymentDate } = computeFirstPayment({
    isRecurring,
    scheduleType: data.scheduleType,
    scheduleConfig: data.scheduleConfig,
    amountTier,
    resolvedAmounts: data.resolvedScheduleAmounts,
    makeUpEnabled: Boolean(data.makeUpMissedDates),
    addOnsTotal,
    tipAmount,
  });

  // Keep tip and totals in context so the summary and the payment panel agree.
  useEffect(() => {
    update({ tipPct, customTipAmount, grandTotal, firstPaymentAmount, firstPaymentDate });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipPct, customTipAmount, grandTotal, firstPaymentAmount, firstPaymentDate]);

  const customNoteFields = useMemo(() => {
    const combined = normalizeNoteFields(campaignMeta.goalsDates?.customNotes);
    const seen = new Set(combined.map((f) => String(f.key ?? "").trim()));
    if (campaignMeta.goalsDates?.showGlobalNote) {
      normalizeNoteFields(campaignMeta.globalNote).forEach((f) => {
        const key = String(f.key ?? "").trim();
        if (key && key !== "global_cause_dropdown" && !seen.has(key)) {
          seen.add(key);
          combined.push(f);
        }
      });
    }
    return combined;
  }, [campaignMeta]);

  const validateNotes = () => {
    const answers = data.customNoteValues ?? {};
    const errors = Object.fromEntries(
      customNoteFields
        .filter((f) => {
          if (!f.required) return false;
          if (f.type === "checkbox") return !answers[f.key];
          return !String(answers[f.key] ?? "").trim();
        })
        .map((f) => [f.key, true])
    );
    return errors;
  };

  const resetIdempotencyForRetry = () => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("hc_submit_idempotency");
        sessionStorage.removeItem("hc_idempotency_key_checkout_submit");
      }
    } catch {}
    try { resetIdempotencyKeyForChangedIntent(); } catch {}
    update({ idempotencyKey: "" });
  };

  const handleStartPayment = async () => {
    if (submitting) return;

    const noteErrors = validateNotes();
    if (Object.keys(noteErrors).length > 0) {
      setSubmitError("Please fill in all required fields.");
      return;
    }

    if (isPreview || isEditMode) {
      update({ progressPercent: 100 });
    } else {
      const progress = computeDonationProgressFromStorage({
        ...data,
        paymentMethod: gatewayState.gateway ?? data.paymentMethod,
      });
      update({ progressPercent: progress.percent });
    }

    if (isPreview) {
      update({
        donationId: "preview",
        guestSessionId: null,
        stripeClientSecret: null,
        stripePublishableKey: null,
        submitted: true,
      });
      setPhase("pay");
      return;
    }

    if (isEditMode) {
      let scheduleId = "";
      try {
        scheduleId = JSON.parse(sessionStorage.getItem("hc_schedule_edit") || "{}").scheduleId ?? "";
      } catch (_) {}
      setSubmitting(true);
      setSubmitError(null);
      try {
        await submitScheduleEditForm(scheduleId, buildEditPayload({
          data, amountTier, currency, tipAmount, tipPct, customTipParsed,
        }));
        sessionStorage.removeItem("hc_schedule_edit");
        sessionStorage.removeItem("hc_donation");
        sessionStorage.removeItem("campaignData");
        router.push(`/dashboard/schedules/${encodeURIComponent(scheduleId)}`);
      } catch (err) {
        setSubmitError(err?.message || "Could not update this schedule. Please try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!data.campaignId) {
      setSubmitError("We could not load this form. Please refresh the page and try again.");
      return;
    }

    const overviewError = validateOverviewStep({ paymentMethod: gatewayState.gateway });
    if (overviewError) {
      setSubmitError(overviewError);
      return;
    }

    if (TURNSTILE_ENABLED && turnstileToken.length === 0) {
      setSubmitError("Please wait for the security check to finish.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const body = buildSubmitBody({
        data,
        gateway: gatewayState.gateway,
        amountTier,
        currency,
        isRecurring,
        baseDonation,
        tipAmount,
        tipPct,
        customTipParsed,
        campaignMeta,
      });

      const opts = { method: "POST", body: JSON.stringify(body) };
      if (data.idempotencyKey) opts.idempotencyKey = data.idempotencyKey;
      if (turnstileToken) opts.headers = { "cf-turnstile-response": turnstileToken };

      const res = await apiRequest("donations/submit", opts);

      const { updatePayload } = parsePaymentResponse({ res, data, gatewayState, grandTotal });
      update(updatePayload);
      setPhase("pay");
    } catch (err) {
      const specificCode =
        (err.body && err.body.error && err.body.error.code) ||
        err.code ||
        "NO_CODE";
      const specificMsg =
        (err.body && err.body.error && err.body.error.message) ||
        err.technical ||
        err.message ||
        "An unexpected error occurred. Please try again.";
      const reqId = (err.body && err.body.error && err.body.error.requestId) || "";

      const codeToHuman = {
        GATEWAY_CONFIG_NOT_FOUND_IN_SETTINGS:
          "The payment system switched to a backup card but that card is not fully saved in Admin → Settings → Payment.",
        SETTINGS_GATEWAY_CREDENTIAL_MISSING:
          "A payment card's publishable key is not saved. Re-save both Stripe cards in Admin → Settings → Payment.",
        SETTINGS_ENCRYPTION_KEY_MISSING:
          "Server environment SETTINGS_ENCRYPTION_KEY is missing or changed.",
        SETTINGS_GATEWAY_CREDENTIAL_DECRYPT_EMPTY:
          "A payment card's encrypted key could not be decrypted.",
        SETTINGS_GATEWAY_CREDENTIAL_INVALID:
          "A payment card's publishable key is not valid. Re-paste the correct pk_ key.",
      };
      const humanMsg = codeToHuman[specificCode] || specificMsg;
      setSubmitError(`${humanMsg}${reqId ? ` (Ref: ${reqId})` : ""}`);

      const status = Number(err?.statusCode ?? err?.status ?? 0);
      if (status === 409) {
        setSubmitError("We detected a duplicate submit and kept the first result — no double charge occurred.");
      }
      if (status >= 400 && status < 500 && status !== 401 && status !== 403 && status !== 404) {
        resetIdempotencyForRetry();
      }
    } finally {
      setTurnstileToken("");
      setTurnstileReset((value) => value + 1);
      setSubmitting(false);
    }
  };

  const base = data.campaign ? `/${data.campaign}` : "/donate";

  /*
    The pay screen keeps its own two-column shell, but the summary now behaves like every other
    step: on a phone it is a sheet behind "View summary", not a block above the card form. The
    total and the trigger sit in the same sticky row the wizard uses.
  */
  const [summaryOpen, setSummaryOpen] = useState(false);
  /* The card form portals its pay button into this slot, so on a phone the bar sits last —
     under the total row — the same order every other step uses. */
  const [payBarSlot, setPayBarSlot] = useState(null);
  const payTotal = Number(firstPaymentAmount || grandTotal || 0);

  useEffect(() => {
    if (!summaryOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [summaryOpen]);

  if (phase === "pay") {
    return (
      <main
        style={donationThemeStyle}
        className="min-h-screen min-h-[100dvh] bg-[#F9F9F9] pt-[72px] sm:pt-[78px] pb-0 lg:pb-16 px-3 sm:px-4"
      >
        <DonateFormHeader maxWidth="max-w-5xl" />
        <div className="max-w-5xl mx-auto">
          <StepProgress current={3} />

          <div className="flex flex-col lg:flex-row items-start gap-5">
            <div className="flex-1 min-w-0 w-full">
              <PaymentPanel actionSlot={payBarSlot} />
            </div>

            {/* Desktop keeps the summary as a side column. */}
            <div className="hidden lg:block">
              <DonationPreview currentStep={3} />
            </div>
          </div>

          {/* Phone: the running total and the summary trigger, exactly as on steps 1 and 2. */}
          <div className="mt-5 flex items-center justify-between gap-3 lg:hidden">
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] font-medium leading-none text-[#AEAEAE]">Total</span>
              <span className="mt-1 min-w-0 truncate text-[24px] font-bold leading-none text-[#EA3335]">
                {payTotal > 0 ? `${sym}${payTotal.toFixed(2)}` : ""}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSummaryOpen(true)}
              aria-haspopup="dialog"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[12px] font-semibold text-[#737373] transition-colors hover:text-[#EA3335]"
            >
              View summary
              <span aria-hidden="true">›</span>
            </button>
          </div>

          {/* The pay button lands here — under the total row, sticking to the bottom edge,
              which is the order every other step uses. Preview has no card form, so the slot
              is not rendered there and would otherwise be an empty bar. */}
          {!isPreview && (
            <div
              ref={setPayBarSlot}
              className="lg:hidden sticky bottom-0 z-30 -mx-3 sm:-mx-4 mt-3 border-t border-[#EBEBEB] bg-white/95 px-3 sm:px-4 pt-2.5 backdrop-blur"
              style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
            />
          )}

          <SummarySheet
            open={summaryOpen}
            onClose={() => setSummaryOpen(false)}
            hiddenClassName="lg:hidden"
          >
            <DonationPreview currentStep={3} showHeading={false} />
          </SummarySheet>
        </div>
      </main>
    );
  }

  const nextLabel = isEditMode
    ? (submitting ? "Updating…" : "Update Schedule")
    : isPreview
    ? "Preview Confirmation"
    : submitting
    ? "Starting payment…"
    : isRecurring
    ? "Continue to payment"
    : `Donate ${sym}${grandTotal.toFixed(2)}`;

  return (
    <StepLayout
      step={3}
      onNext={handleStartPayment}
      onPrev={() => handlePrev(2)}
      prevLabel="Back"
      nextLabel={nextLabel}
      /* The submit takes a moment: show a spinner and one line, so it never looks frozen. */
      busy={submitting}
      busyHint={
        submitting
          ? isRecurring
            ? "Setting up your secure recurring payment. This takes a few seconds."
            : "Setting up your secure payment. This takes a few seconds."
          : ""
      }
    >
      <div className="flex flex-col gap-4">

        {!isPreview && !isEditMode ? (
          <PaymentGatewaySelector
            isRecurring={isRecurring}
            initialGateway={["stripe", "paypal"].includes(data.paymentMethod) ? data.paymentMethod : null}
            paymentMethods={paymentMethods}
            onChange={setGatewayState}
            donorData={{
              firstName: data.firstName,
              lastName: data.lastName,
              email: data.email,
              donorCountryCode: data.donorCountryCode,
              utm_source: data.utm_source,
              utm_medium: data.utm_medium,
              utm_campaign: data.utm_campaign,
              utm_term: data.utm_term,
              utm_content: data.utm_content,
              info: {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                donorCountryCode: data.donorCountryCode,
                countryCode: data.donorCountryCode,
              },
            }}
            currency={currency}
            amount={baseDonation}
          />
        ) : null}

        {isOneTime && allowRecurring && showOneTimeUpsell && (
          <OneTimeUpsell
            amount={amountTier}
            currency={currency}
            onSwitch={() => {
              /*
                The donor is already at the payment step with their details filled. The flag
                tells Step 1 to come straight back here after the schedule is set, instead of
                sending them through the details step again. It is cleared when used, so it
                applies to this one switch only.
              */
              update({ paymentType: "recurring", returnToStep: 3 });
              router.push(`${base}/1`);
            }}
          />
        )}

        {submitError && (
          <Alert variant="destructive">
            <AlertDescription className="text-[13px]">{submitError}</AlertDescription>
          </Alert>
        )}

        {!isPreview && !isEditMode ? (
          <TurnstileBox onToken={setTurnstileToken} resetKey={turnstileReset} />
        ) : null}

      </div>
    </StepLayout>
  );
};

export default Step3Payment;
