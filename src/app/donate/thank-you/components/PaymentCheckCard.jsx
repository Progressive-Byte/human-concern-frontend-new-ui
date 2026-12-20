"use client";

const MODES = {
  checking: {
    title: "Checking your payment…",
    message: "Please keep this tab open while we confirm your donation.",
    accent: "text-[#383838]",
  },
  processing: {
    title: "Payment is processing…",
    message: "Your bank has not confirmed the payment yet. We will email you as soon as it is confirmed.",
    accent: "text-[#B45309]",
  },
  error: {
    title: "We couldn't confirm your payment yet",
    message: "Your payment may still be processing. Please check again.",
    accent: "text-[#B91C1C]",
  },
};

const PaymentCheckCard = ({ mode = "checking", message = "", onRetry, retrying = false }) => {
  const view = MODES[mode] || MODES.checking;
  const isChecking = mode === "checking";

  return (
    <main className="min-h-screen bg-[#F6F6F6] pt-[140px] px-4">
      <div className="mx-auto max-w-[720px] rounded-2xl border border-[#EBEBEB] bg-white p-6">
        <div className="flex items-start gap-4">
          {isChecking ? (
            <svg className="h-7 w-7 shrink-0 animate-spin text-[#383838]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[14px] font-bold ${
                mode === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              !
            </span>
          )}
          <div className="min-w-0">
            <h1 className={`text-[20px] font-bold ${view.accent}`}>{view.title}</h1>
            <p className="mt-1 text-[13px] text-[#737373]">{message || view.message}</p>
            {onRetry && !isChecking ? (
              <button
                type="button"
                onClick={onRetry}
                disabled={retrying}
                className="mt-4 cursor-pointer rounded-xl bg-[#383838] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#222] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {retrying ? "Checking…" : mode === "error" ? "Try Again" : "Check again"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
};

export default PaymentCheckCard;
