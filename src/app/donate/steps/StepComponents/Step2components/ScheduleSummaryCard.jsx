"use client";

import { distributeAmount } from "@/utils/causeSplit";
import { recurringFrequencyHint } from "@/utils/recurringFrequency";

/*
  The short summary for an open-ended recurring plan: the one amount that matters, how
  often it is taken, and when the first one is.

  An open-ended plan has no end and so no total. Listing every date to 364 would show a
  made-up total, and a yearly figure would be a guess, so neither is shown. Only the
  per-payment amount is real here.
*/

function perPaymentLabel({ frequency, interval }) {
  const freq = String(frequency || "").toLowerCase();
  if (freq === "daily") return "per day";
  if (freq === "weekly") return "per week";
  if (freq === "monthly") return "per month";
  if (freq === "yearly") return "per year";
  if (freq === "custom" || freq === "interval") {
    const n = Math.max(1, Number(interval) || 1);
    return `every ${n} day${n === 1 ? "" : "s"}`;
  }
  return "";
}

const ScheduleSummaryCard = ({
  sym,
  effectiveAmount,
  frequency,
  interval,
  firstDate,
  causeSplit,
  causeLabelById,
}) => {
  const amount = Number(effectiveAmount) || 0;
  const label = perPaymentLabel({ frequency, interval });
  const hint = recurringFrequencyHint({ frequency, interval });

  const split = causeSplit && Object.keys(causeSplit).length > 1
    ? distributeAmount(amount, causeSplit)
    : [];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] p-4">

      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[22px] font-bold tabular-nums text-[#383838]">
          {sym}{amount.toLocaleString()}
        </span>
        <span className="text-[13px] text-[#737373]">{label}</span>
      </div>

      <div className="flex flex-col gap-1.5 text-[12px] text-[#383838]">
        <span>{hint}</span>

        {firstDate ? (
          <span>
            First payment on <span className="font-medium">{firstDate}</span>
          </span>
        ) : null}
      </div>

      {split.length > 0 ? (
        <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[#E5E5E5] pt-2.5">
          {split.map(({ causeId, amount: part }) => (
            <span key={causeId} className="text-[11px] tabular-nums text-[#8C8C8C]">
              {causeLabelById?.[causeId] ?? causeId}:{" "}
              <span className="font-medium text-[#737373]">{sym}{part.toFixed(2)}</span>
            </span>
          ))}
        </div>
      ) : null}

      <p className="border-t border-[#E5E5E5] pt-2.5 text-[12px] text-[#737373]">
        <span className="font-medium text-[#383838]">Ongoing.</span> This plan continues until you cancel it.
      </p>

    </div>
  );
};

export default ScheduleSummaryCard;
