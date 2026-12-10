import { distributeAmount } from "@/utils/causeSplit";

const DateAmountRow = ({ d, override, effectiveAmount, sym, onChange, disabled = false, readOnly = false, causeSplit, causeLabelById, resolved = null }) => {
  const isOverridden  = override !== "";
  // The resolved amount already carries the last-installment remainder, so it is what the donor
  // will actually be charged — show it instead of the plain per-date default.
  const fallbackAmount = resolved !== null && resolved !== undefined ? Number(resolved) : effectiveAmount;
  const displayAmount = isOverridden ? Number(override) : fallbackAmount;
  const showCauseSplit = causeSplit && Object.keys(causeSplit).length > 1;
  const causeBreakdown = showCauseSplit ? distributeAmount(displayAmount, causeSplit) : [];

  /*
    Two different reasons a row cannot be edited, and they must not look the same:
    a date already gone (no amount is ever charged for it) and a locked open-ended plan
    (every date IS charged, the donor just cannot set the amount per date).
  */
  if (disabled) {
    return (
      <div className="flex items-center gap-2 opacity-40">
        <span className="text-[11px] text-[#737373] w-[88px] shrink-0 font-medium tabular-nums">{d}</span>
        <div className="flex-1 flex items-center px-3 py-2 text-[11px] text-[#AEAEAE] bg-[#F5F5F5] border border-[#E5E5E5] rounded-xl">
          Past date
        </div>
        <span className="text-[12px] font-semibold shrink-0 whitespace-nowrap text-right tabular-nums text-[#AEAEAE]">—</span>
      </div>
    );
  }

  if (readOnly) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[#737373] w-[88px] shrink-0 font-medium tabular-nums">{d}</span>
        <div className="flex-1 flex items-center justify-between px-3 py-2 bg-[#F5F5F5] border border-[#E5E5E5] rounded-xl">
          <span className="text-[11px] text-[#AEAEAE]">Set by the plan</span>
          <span className="text-[13px] font-semibold text-[#383838] tabular-nums">
            {sym}{displayAmount.toLocaleString()}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-[#737373] w-[88px] shrink-0 font-medium tabular-nums">{d}</span>
        {/*
          The currency sits in the row, not pinned over the input with fixed padding. A wider
          symbol such as CA$ used to overlap the value, and the first digit looked missing.
        */}
        <div className="flex-1">
          <div className={`flex items-center rounded-xl border bg-white transition-colors ${
            isOverridden ? "border-[#EA3335]" : "border-[#E5E5E5] focus-within:border-[#EA3335]"
          }`}>
            <span className="shrink-0 pl-3 pr-1 text-[13px] font-medium text-[#737373] select-none">
              {sym}
            </span>
            <input
              type="number"
              value={override}
              placeholder={String(fallbackAmount)}
              min={0}
              onChange={(e) => onChange(d, e.target.value)}
              className="min-w-0 flex-1 bg-transparent py-2 pr-3 pl-0 text-[13px] sm:text-[16px] text-[#383838] outline-none"
            />
          </div>
        </div>
        <span className={`text-[12px] font-semibold shrink-0 whitespace-nowrap text-right tabular-nums ${
          isOverridden ? "text-[#EA3335]" : "text-[#383838]"
        }`}>
          {sym}{displayAmount.toLocaleString()}
        </span>
      </div>

      {/* Aligned with the date column, so the split never depends on the amount's width. */}
      {showCauseSplit && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 pl-[96px]">
          {causeBreakdown.map(({ causeId, amount }) => (
            <span key={causeId} className="text-[10px] text-[#8C8C8C] tabular-nums">
              {causeLabelById?.[causeId] ?? causeId}: <span className="font-medium text-[#737373]">{sym}{amount.toFixed(2)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default DateAmountRow;
