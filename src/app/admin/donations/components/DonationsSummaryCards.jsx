"use client";

import KpiCard from "@/app/admin/components/KpiCard";
import { currencyTotalsParts } from "@/utils/helpers";

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M8 6h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 12h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 18h13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M3 6h.01" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M3 12h.01" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M3 18h.01" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DollarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TipIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 2a7 7 0 0 0-4 12.75V20a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-5.25A7 7 0 0 0 12 2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M9.5 23h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function FeeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M7 3h10v18l-5-3-5 3V3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9.5 8h5M9.5 12h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SkeletonCard() {
  return (
    <div className="hc-animate-fade-up hc-hover-lift rounded-2xl border border-solid border-[#E5E7EB] bg-[#FAFAFA] p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-28 animate-pulse rounded bg-[#F3F4F6]" />
          <div className="mt-3 h-9 w-16 animate-pulse rounded bg-[#F3F4F6]" />
        </div>
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#F3F4F6]" />
      </div>
    </div>
  );
}

const DonationsSummaryCards = ({ summary = {}, summaryByCurrency = [], loading = false }) => {
  const s = summary || {};

  return (
    <section className="hc-kpi-grid">
      {loading ? (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      ) : (
        <>
          <KpiCard label="Total Transactions" value={Number(s.totalTransactions || 0)} icon={<ListIcon />} iconPosition="left" />
          <KpiCard label="Completed" value={Number(s.completedTransactions || 0)} icon={<CheckIcon />} iconPosition="left" />
          <KpiCard label="Total Amount" value={currencyTotalsParts(summaryByCurrency, "totalAmount")} icon={<DollarIcon />} iconPosition="left" />
          <KpiCard label="Tips Collected" value={currencyTotalsParts(summaryByCurrency, "tipsCollected")} icon={<TipIcon />} iconPosition="left" />
          <KpiCard label="Processing Fees" value={currencyTotalsParts(summaryByCurrency, "totalFees")} icon={<FeeIcon />} iconPosition="left" />
          <KpiCard label="Net Received" value={currencyTotalsParts(summaryByCurrency, "netCollected")} icon={<DollarIcon />} iconPosition="left" />
        </>
      )}
    </section>
  );
}

export default DonationsSummaryCards;