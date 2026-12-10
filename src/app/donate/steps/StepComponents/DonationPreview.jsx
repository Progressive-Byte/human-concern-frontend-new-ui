"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import Section from "@/components/ui/Section";
import { useDonation } from "@/context/DonationContext";
import { generateDatesInRange } from "./countOccurrences";
import { distributeAmount } from "@/utils/causeSplit";
import { computeFirstPayment, resolveFirstInstallment, tipOnBase } from "./firstPayment";

const CURRENCY_SYMBOLS = { USD: "$", GBP: "£", EUR: "€", CAD: "CA$" };

const DonationPreview = ({ currentStep, showHeading = true }) => {
  const pathname = usePathname();
  const isPreview = pathname.startsWith("/admin/forms/preview");
  const { data } = useDonation();
  const sym = CURRENCY_SYMBOLS[data.currency] ?? "$";

  const effectiveAmountTier = data.amountTier && Number.isFinite(data.amountTier)
    ? data.amountTier
    : (data.amount && Number.isFinite(Number(data.amount)) ? Number(data.amount) : 0);

  const enableTipping = useMemo(() => {
    try {
      const meta = JSON.parse(sessionStorage.getItem("campaignData") || "{}");
      const completed = Boolean(meta.sectionsCompleted?.goalsDates);
      if (isPreview && !completed) return false;
      return meta.goalsDates?.enableTipping ?? true;
    } catch { return true; }
  }, [isPreview]);

  const showPayment = effectiveAmountTier > 0;

  // baseTotal is the full schedule total (used for per-date subtotal rows)
  const baseTotal = (data.scheduleType === "specific_dates" && data.perDateTotal != null)
    ? data.perDateTotal
    : effectiveAmountTier * (data.installmentCount ?? 1);

  const isRecurring      = data.paymentType === "recurring";

  // grandTotalBase: for recurring show per-payment amount, for one-time show full amount
  const grandTotalBase = isRecurring ? effectiveAmountTier : baseTotal;

  /*
    The tip is charged with EVERY payment, so its amount is the per-payment figure, not a
    one-time extra. `tipBasis` is what one payment's base is for a recurring plan.
  */
  const tipBasis = isRecurring
    ? resolveFirstInstallment({
        isRecurring,
        scheduleType: data.scheduleType,
        scheduleConfig: data.scheduleConfig,
        amountTier: effectiveAmountTier,
      }).base
    : baseTotal;

  const tipPerPayment = (currentStep >= 1 && enableTipping)
    ? tipOnBase({ base: tipBasis, tipPct: data.tipPct, customTipAmount: data.customTipAmount })
    : 0;
  // One-time donations have a single payment, so its tip is simply the full charge's tip.
  const tipAmount = tipPerPayment;
  const hasTip = tipAmount > 0;
  const showAddons = currentStep >= 1 && (data.addOnBreakdown?.length > 0 || hasTip);
  const isSpecificDates  = isRecurring && data.scheduleType === "specific_dates";
  const isDateRange      = isRecurring && data.scheduleType === "date_range";

  // Build per-date rows for specific_dates
  const dateRows = useMemo(() => {
    if (!isSpecificDates) return [];
    const dates     = data.scheduleConfig?.dates ?? [];
    const overrides = data.scheduleConfig?.dateAmounts ?? {};
    return [...dates]
      .sort()
      .map((isoDate) => {
        const d        = isoDate.split("T")[0];
        const isCustom = overrides[d] !== undefined;
        const amt      = isCustom ? Number(overrides[d]) : effectiveAmountTier;
        return { d, amt, isCustom };
      });
  }, [isSpecificDates, data.scheduleConfig, effectiveAmountTier]);

  // Build per-date rows for date_range. An open-ended plan runs forever (its stored endDate is
  // only the 12-month horizon), so it has no fixed list; only a finite plan with a start and end
  // date shows each date here.
  const dateRangeRows = useMemo(() => {
    if (!isDateRange || data.openEnded) return [];
    const overrides = data.scheduleConfig?.dateAmounts ?? {};
    const start = data.scheduleConfig?.startDate?.split("T")[0];
    const end   = data.scheduleConfig?.endDate?.split("T")[0];
    const freq  = data.scheduleConfig?.frequency ?? "daily";
    if (!start || !end) return [];
    return generateDatesInRange(start, end, freq, data.scheduleConfig?.customInterval ?? 1, data.scheduleConfig?.daysOfWeek ?? []).map((d) => {
      const isCustom = overrides[d] !== undefined;
      const amt      = isCustom ? Number(overrides[d]) : effectiveAmountTier;
      return { d, amt, isCustom };
    });
  }, [isDateRange, data.openEnded, data.scheduleConfig, effectiveAmountTier]);

  // The first charge is the first instalment plus every one-time extra (add-ons) and that
  // instalment's own tip. Show it so the recurring summary isn't read as "every payment costs this".
  const { amount: firstPayment, date: firstPaymentDate } = computeFirstPayment({
    isRecurring,
    scheduleType: data.scheduleType,
    scheduleConfig: data.scheduleConfig,
    amountTier: effectiveAmountTier,
    resolvedAmounts: data.resolvedScheduleAmounts,
    makeUpEnabled: Boolean(data.makeUpMissedDates),
    addOnsTotal: data.addOnsTotal,
    tipAmount,
  });
  const extrasTotal = (data.addOnsTotal ?? 0) + tipAmount;

  const MAX_VISIBLE = 5;
  const visibleRows      = dateRows.slice(0, MAX_VISIBLE);
  const hiddenCount      = dateRows.length - MAX_VISIBLE;
  const visibleRangeRows = dateRangeRows.slice(0, MAX_VISIBLE);
  const hiddenRangeCount = dateRangeRows.length - MAX_VISIBLE;

  return (
    <div className="lg:sticky lg:top-[172px] self-start w-full lg:w-[272px] shrink-0">
      <div className="bg-white rounded-2xl p-5">
        {showHeading ? (
          <p className="text-[15px] sm:text-[17px] font-bold leading-snug text-[#1A1A1A] mb-3">Donation Summary</p>
        ) : null}

        <div className="flex flex-col">

          {(data.firstName || data.email) && (
            <Section label="Donor">
              <p className="text-[14px] font-semibold text-[#383838] leading-snug">
                {[data.firstName, data.lastName].filter(Boolean).join(" ")}
              </p>
              {data.email && (
                <p className="text-[12px] text-[#8C8C8C] break-all">{data.email}</p>
              )}
              {data.city && (
                <p className="text-[12px] text-[#8C8C8C]">
                  {[data.city, data.country].filter(Boolean).join(", ")}
                </p>
              )}
            </Section>
          )}

          {data.causes?.length > 0 && (
            <Section label="Causes">
              {data.causes.length > 1 && effectiveAmountTier > 0 ? (
                <div className="flex flex-col gap-1">
                  {distributeAmount(effectiveAmountTier, data.causeSplit ?? {}).map(({ causeId, amount }) => {
                    const idx = (data.causeIds ?? []).indexOf(causeId);
                    const label = idx >= 0 ? data.causes[idx] : causeId;
                    return (
                      <div key={causeId} className="flex items-center justify-between gap-2">
                        <span className="text-[12px] text-[#383838] truncate">{label}</span>
                        <span className="text-[12px] font-medium text-[#383838] shrink-0">{sym}{amount.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {data.causes.map((cause) => (
                    <span
                      key={cause}
                      className="text-[11px] font-medium text-[#383838] bg-[#F3F4F6] rounded-full px-2.5 py-1 leading-none"
                    >
                      {cause}
                    </span>
                  ))}
                </div>
              )}
            </Section>
          )}

          {showPayment && (
            <Section label="Payment">

              {/* Payment type badge + count */}
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                  isRecurring
                    ? "bg-[#FFF5F5] text-[#EA3335]"
                    : "bg-[#F3F4F6] text-[#737373]"
                }`}>
                  {isRecurring ? "Recurring Payment" : "One-time"}
                </span>
                {isRecurring && data.installmentCount > 1 && (
                  <span className="text-[11px] text-[#8C8C8C]">
                    × {data.installmentCount} payment{data.installmentCount !== 1 ? "s" : ""}
                  </span>
                )}
              </div>

              {/* One-time: just the big amount */}
              {!isRecurring && (
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-[22px] font-bold text-[#383838] leading-none">
                    {sym}{effectiveAmountTier.toLocaleString()}
                  </span>
                  <span className="text-[12px] text-[#8C8C8C]">{data.currency}</span>
                </div>
              )}

              {/* Recurring: per-payment default */}
              {isRecurring && (
                <div className="flex items-center justify-between text-[12px] mt-1">
                  <span className="text-[#8C8C8C]">Per payment</span>
                  <span className="font-semibold text-[#383838] tabular-nums">
                    {sym}{effectiveAmountTier.toLocaleString()} {data.currency}
                  </span>
                </div>
              )}

              {/* Specific dates: per-date amount list */}
              {isSpecificDates && dateRows.length > 0 && (
                <div className="mt-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#AEAEAE] uppercase tracking-wide mb-1 px-0.5">
                    <span>Date</span>
                    <span>Amount</span>
                  </div>
                  {visibleRows.map(({ d, amt, isCustom }) => (
                    <div
                      key={d}
                      className={`flex items-center justify-between px-2 py-1 rounded-lg ${
                        isCustom ? "bg-[#FFF5F5]" : "bg-[#F9F9F9]"
                      }`}
                    >
                      <span className="text-[11px] text-[#737373] tabular-nums">{d}</span>
                      <div className="flex items-center gap-1">
                        {isCustom && (
                          <span className="text-[9px] font-semibold text-[#EA3335] bg-[#FFEEEE] rounded px-1 leading-4">
                            custom
                          </span>
                        )}
                        <span className={`text-[11px] font-semibold tabular-nums ${
                          isCustom ? "text-[#EA3335]" : "text-[#383838]"
                        }`}>
                          {sym}{amt.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                  {hiddenCount > 0 && (
                    <p className="text-[11px] text-[#AEAEAE] text-center py-0.5">
                      +{hiddenCount} more date{hiddenCount !== 1 ? "s" : ""}
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1.5 mt-0.5 border-t border-[#EBEBEB]">
                    <span className="text-[11px] font-semibold text-[#383838]">Subtotal</span>
                    <span className="text-[13px] font-bold text-[#383838] tabular-nums">
                      {sym}{baseTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* Date range: schedule info + optional per-date breakdown */}
              {isDateRange && data.scheduleConfig?.startDate && (
                <div className="mt-2 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8C8C8C]">From</span>
                    <span className="text-[#383838] font-medium tabular-nums">
                      {data.scheduleConfig.startDate.split("T")[0]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8C8C8C]">To</span>
                    <span className="text-[#383838] font-medium tabular-nums">
                      {data.scheduleConfig.endDate?.split("T")[0]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8C8C8C]">Frequency</span>
                    <span className="text-[#383838] font-medium capitalize">
                      {data.scheduleConfig.frequency}
                    </span>
                  </div>

                  {/* Per-date breakdown when custom amounts exist */}
                  {dateRangeRows.length > 0 && (
                    <>
                      <div className="flex items-center justify-between text-[10px] font-semibold text-[#AEAEAE] uppercase tracking-wide mt-2 mb-0.5 px-0.5">
                        <span>Date</span>
                        <span>Amount</span>
                      </div>
                      {visibleRangeRows.map(({ d, amt, isCustom }) => (
                        <div
                          key={d}
                          className={`flex items-center justify-between px-2 py-1 rounded-lg ${
                            isCustom ? "bg-[#FFF5F5]" : "bg-[#F9F9F9]"
                          }`}
                        >
                          <span className="text-[11px] text-[#737373] tabular-nums">{d}</span>
                          <div className="flex items-center gap-1">
                            {isCustom && (
                              <span className="text-[9px] font-semibold text-[#EA3335] bg-[#FFEEEE] rounded px-1 leading-4">
                                custom
                              </span>
                            )}
                            <span className={`text-[11px] font-semibold tabular-nums ${
                              isCustom ? "text-[#EA3335]" : "text-[#383838]"
                            }`}>
                              {sym}{amt.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                      {hiddenRangeCount > 0 && (
                        <p className="text-[11px] text-[#AEAEAE] text-center py-0.5">
                          +{hiddenRangeCount} more date{hiddenRangeCount !== 1 ? "s" : ""}
                        </p>
                      )}
                    </>
                  )}

                  <div className="flex items-center justify-between pt-1.5 mt-0.5 border-t border-[#EBEBEB]">
                    <span className="text-[11px] font-semibold text-[#383838]">Subtotal</span>
                    <span className="text-[13px] font-bold text-[#383838] tabular-nums">
                      {sym}{baseTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

            </Section>
          )}

          {showAddons && data.addOnBreakdown?.length > 0 && (
            <Section label="Add-ons">
              {data.addOnBreakdown.map((addon) => (
                <div key={addon.id ?? addon.name} className="flex items-center justify-between gap-2">
                  <p className="text-[12px] text-[#383838] truncate">{addon.name}</p>
                  <p className="text-[12px] font-medium text-[#383838] shrink-0">
                    {sym}{Number(addon.total ?? 0).toFixed(2)}
                  </p>
                </div>
              ))}
            </Section>
          )}

          {showAddons && hasTip && (
            <Section label={isRecurring ? "Tip (each payment)" : "Tip"}>
              <div className="flex items-center justify-between">
                <p className="text-[12px] text-[#8C8C8C]">
                  {data.customTipAmount !== "" && data.customTipAmount != null
                    ? "Custom amount"
                    : `${data.tipPct}% of ${isRecurring ? "each payment" : "donation"}`}
                </p>
                <p className="text-[12px] font-medium text-[#383838]">
                  {sym}{tipAmount.toFixed(2)}
                </p>
              </div>
            </Section>
          )}

          {/* Recurring + Step 3: the exact amount charged first (first installment + add-ons + tip) */}
          {showPayment && isRecurring && currentStep >= 3 && (
            <div className="mt-3 rounded-xl border border-[#FFE0E0] bg-[#FFF5F5] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#EA3335]">
                  First payment{firstPaymentDate ? ` · ${firstPaymentDate}` : ""}
                </span>
                <span className="text-[15px] font-bold text-[#EA3335] tabular-nums shrink-0">
                  {sym}{firstPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              {extrasTotal > 0 && (
                <p className="text-[11px] text-[#EA3335] mt-0.5">
                  Includes{" "}
                  {[
                    (data.addOnsTotal ?? 0) > 0 ? `${sym}${Number(data.addOnsTotal).toFixed(2)} add-ons` : null,
                    tipAmount > 0 ? `${sym}${tipAmount.toFixed(2)} tip` : null,
                  ].filter(Boolean).join(" + ")}
                </p>
              )}
            </div>
          )}

          {/*
            Recurring: two figures, because there are two different questions.
            "Due today" is what the card is charged now — it matches the sticky bar and the pink
            first-payment box. The whole commitment sits underneath, named as a sum so it is never
            read as a charge taken now.
            One-time: a single charge, so one "Total" is enough.
          */}
          {showPayment && (
            isRecurring ? (
              <>
                <div className="flex items-center justify-between pt-3.5">
                  <p className="text-[13px] font-semibold text-[#383838]">Due today</p>
                  <p className="text-[20px] font-bold text-[#EA3335] leading-none">
                    {sym}{firstPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                {/*
                  An open-ended plan has no fixed count — its horizon is only a scheduling window,
                  so a "total over N" would state a commitment that was never made. Show the
                  per-payment figure instead.
                */}
                <div className="mt-2 flex items-center justify-between border-t border-[#E5E5E5] pt-2">
                  <p className="text-[11px] text-[#8C8C8C]">
                    {data.openEnded
                      ? "Then each payment"
                      : `Total over ${data.installmentCount ?? 1} payment${(data.installmentCount ?? 1) !== 1 ? "s" : ""}`}
                  </p>
                  <p className="text-[12px] font-semibold text-[#383838] tabular-nums">
                    {sym}{(data.openEnded
                      ? effectiveAmountTier + tipAmount
                      : baseTotal + (data.addOnsTotal ?? 0) + tipAmount * (data.installmentCount ?? 1)
                    ).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between pt-3.5">
                <p className="text-[13px] font-semibold text-[#383838]">Total</p>
                <p className="text-[20px] font-bold text-[#EA3335] leading-none">
                  {sym}{(baseTotal + (data.addOnsTotal ?? 0) + tipAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            )
          )}

        </div>
      </div>
    </div>
  );
}

export default DonationPreview;
