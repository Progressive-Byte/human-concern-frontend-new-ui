"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import PaymentReceiptCard from "@/components/thank-you/PaymentReceiptCard";
import { Spinner } from "@/components/common/SvgIcon";

/*
  The receipt lives in a modal so the thank-you page does not need a scroll to find it.
  The breakdown itself stays in PaymentReceiptCard, so the screen, the PDF and the email
  keep drawing the same data.
*/
const ReceiptModal = ({ open, onClose, receipt, error, onRetry, donationId, email }) => {
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Donation receipt"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="m-0 text-[16px] font-semibold text-[#383838]">Donation Receipt</h2>
            <p className="mt-0.5 text-[12px] text-[#737373]">
              Here is the breakdown of your donation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#F6F6F6] hover:text-[#383838] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          {!receipt && !error && !donationId ? (
            <p className="py-10 text-center text-[13px] text-[#737373]">
              We could not find a receipt for this donation.
            </p>
          ) : !receipt && !error ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[13px] text-[#737373]">
              <span className="text-[#737373]">{Spinner}</span>
              Loading your receipt...
            </div>
          ) : (
            <PaymentReceiptCard
              receipt={receipt}
              error={error}
              onRetry={onRetry}
              donationId={donationId}
              email={email}
            />
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
};

export default ReceiptModal;
