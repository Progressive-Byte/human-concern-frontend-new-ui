"use client";

import { CreditCard, Wallet } from "lucide-react";
import { cardField, money, clamp } from "./simplePreviewUtils";

export function PreviewFeeSlider({ value, min, max, extra, symbol, onChange }) {
  const ratio = max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
  const ticks = [0, 5, 10, 15, 20].filter((tick) => tick >= min && tick <= max);
  const scaleTicks = ticks.length >= 2 ? ticks : [min, max];

  return (
    <div className="mt-4">
      <div className="relative flex h-5 items-center">
        <div aria-hidden="true" className="absolute inset-x-0 h-2 rounded-full bg-[#f3f3f3] shadow-[inset_0_1px_2px_rgb(10_10_10_/_0.15)]" />
        <div
          aria-hidden="true"
          className="absolute h-2 rounded-full bg-[#e32226] transition-[width,opacity] duration-200"
          style={{ width: `${ratio * 100}%`, opacity: 0.2 + ratio * 0.8 }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label="Extra percentage to help cover costs"
          onChange={(event) => onChange(Number(event.target.value))}
          className="relative z-10 h-5 w-full cursor-pointer accent-[#e32226]"
        />
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between px-[11px]">
        {scaleTicks.map((tick) => (
          <span
            key={tick}
            className={`size-1 rounded-full ${tick <= value ? "bg-[#e32226]" : "bg-[#dddddd]"}`}
          />
        ))}
      </div>
      <p className="mt-3 text-[0.8125rem] leading-snug text-[#383838]">
        {value > 0 ? (
          <>
            I&apos;ll give an additional <span className="font-semibold text-[#0a0a0a]">{value}%</span>,
            equivalent to <span className="font-semibold text-[#0a0a0a]">{money(extra, symbol)}</span>, to
            help cover processing fees and other costs.
          </>
        ) : (
          "No extra added."
        )}
      </p>
    </div>
  );
}

export function PreviewPaymentStep({
  headers,
  fullName,
  organization,
  value,
  extra,
  feePct,
  addOnTotal,
  chosenPurposeDetails,
  isMonthly,
  totalLabel,
  symbol,
  payLabel,
  method,
  setMethod,
  payNotice,
  onPay,
  onBack,
}) {
  const chosenPurposeNames = chosenPurposeDetails.map((purpose) => purpose.name).filter(Boolean);

  return (
    <>
      <p className="mt-4 text-[0.8125rem] text-[#383838]">
        You are donating to <span className="font-semibold text-[#0a0a0a]">{headers}</span>.
      </p>

      <dl className="mt-4 flex flex-col gap-2 rounded-lg border border-[#dddddd] bg-[#f3f3f3] px-4 py-3 text-[0.8125rem]">
        {fullName ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="shrink-0 text-[#383838]">Donor</dt>
            <dd className="min-w-0 truncate text-right font-semibold text-[#0a0a0a]">{fullName}</dd>
          </div>
        ) : null}
        {organization ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="shrink-0 text-[#383838]">Organization</dt>
            <dd className="min-w-0 truncate text-right font-semibold text-[#0a0a0a]">{organization}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[#383838]">Donation amount</dt>
          <dd className="font-semibold text-[#0a0a0a]">
            {money(value, symbol)}
            {isMonthly ? " / month" : ""}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[#383838]">{feePct > 0 ? `Fees (${feePct}%)` : "Fees"}</dt>
          <dd className="font-semibold text-[#0a0a0a]">{money(extra, symbol)}</dd>
        </div>
        {addOnTotal > 0 ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[#383838]">Add-ons</dt>
            <dd className="font-semibold text-[#0a0a0a]">{money(addOnTotal, symbol)}</dd>
          </div>
        ) : null}
        {chosenPurposeNames.length > 0 ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[#383838]">Causes</dt>
            <dd className="max-w-[65%] text-right font-semibold text-[#0a0a0a]">
              {chosenPurposeNames.join(", ")}
            </dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-[#383838]">Donation type</dt>
          <dd className="font-semibold text-[#0a0a0a]">
            {isMonthly ? "Monthly · ongoing until you cancel" : "One-time"}
          </dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-[#eeeeee] pt-2">
          <dt className="font-semibold text-[#0a0a0a]">{isMonthly ? "Charged each month" : "Total charged"}</dt>
          <dd className="text-[1rem] font-semibold text-[#e32226]">{totalLabel}</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-col gap-3">
        <p className="text-[0.8125rem] text-[#383838]">Choose how you would like to pay.</p>

        <button
          type="button"
          onClick={() => setMethod("googlePay")}
          aria-pressed={method === "googlePay"}
          className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border bg-white px-4 text-[0.9375rem] font-semibold transition-colors ${
            method === "googlePay" ? "border-[#e32226] text-[#e32226]" : "border-[#dddddd] text-[#0a0a0a] hover:bg-[#f3f3f3]"
          }`}
        >
          <Wallet className="size-4" aria-hidden="true" />
          Google Pay
        </button>

        <button
          type="button"
          onClick={() => setMethod("card")}
          aria-pressed={method === "card"}
          className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border bg-white px-4 text-[0.9375rem] font-semibold transition-colors ${
            method === "card" ? "border-[#e32226] text-[#e32226]" : "border-[#dddddd] text-[#0a0a0a] hover:bg-[#f3f3f3]"
          }`}
        >
          <CreditCard className="size-4" aria-hidden="true" />
          Debit/Credit Card
        </button>
      </div>

      {method === "googlePay" ? (
        <p className="mt-3 text-[0.8125rem] text-[#383838]">Google Pay is not available in this preview.</p>
      ) : null}

      {method === "card" ? (
        <>
          <div className="mt-4 text-[0.8125rem] text-[#383838]">
            <p>Card details</p>
            <input readOnly placeholder="Card number" className={`${cardField} mt-2`} />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input readOnly placeholder="MM / YY" className={cardField} />
              <input readOnly placeholder="CVC" className={cardField} />
            </div>
          </div>
          <div className="mt-4 text-[0.8125rem] text-[#383838]">
            <p>Billing address</p>
            <input readOnly placeholder="Street address" className={`${cardField} mt-2`} />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input readOnly placeholder="City" className={cardField} />
              <input readOnly placeholder="Postal code" className={cardField} />
            </div>
            <input readOnly placeholder="Country" className={`${cardField} mt-2`} />
          </div>
        </>
      ) : null}

      {payNotice ? (
        <p role="alert" className="mt-4 text-center text-[0.8125rem] text-[#e32226]">
          {payNotice}
        </p>
      ) : null}

      {method === null ? (
        <div className="mt-5 border-t border-[#eeeeee] pt-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-md border border-[#dddddd] bg-white px-6 text-[0.9375rem] font-semibold text-[#0a0a0a] transition-colors hover:bg-[#f3f3f3]"
          >
            Back
          </button>
        </div>
      ) : (
        <div className="mt-4 border-t border-[#eeeeee] pt-3">
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-12 items-center justify-center rounded-md border border-[#dddddd] bg-white px-6 text-[0.9375rem] font-semibold text-[#0a0a0a] transition-colors hover:bg-[#f3f3f3]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={onPay}
              className="inline-flex min-h-12 items-center justify-center whitespace-nowrap rounded-md bg-[#e32226] px-3 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-[#c51e21]"
            >
              {payLabel}
            </button>
          </div>
          <p className="mt-3 text-center text-[0.75rem] text-[#383838]">
            Payments are handled securely by Stripe.
          </p>
        </div>
      )}
    </>
  );
}
