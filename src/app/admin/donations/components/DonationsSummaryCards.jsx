"use client";

import { CheckCircle2, DollarSign, Lightbulb, List, ReceiptText, Wallet } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";
import { currencyTotalsParts } from "@/utils/helpers";

const DonationsSummaryCards = ({ summary = {}, summaryByCurrency = [], loading = false }) => {
  const s = summary || {};

  if (loading) {
    return (
      <section className="hc-kpi-grid">
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
      </section>
    );
  }

  return (
    <section className="hc-kpi-grid">
      <KpiCard label="Total Transactions" value={Number(s.totalTransactions || 0)} icon={<List className="size-5" />} iconPosition="left" />
      <KpiCard label="Completed" value={Number(s.completedTransactions || 0)} icon={<CheckCircle2 className="size-5" />} iconPosition="left" />
      <KpiCard label="Total Amount" value={currencyTotalsParts(summaryByCurrency, "totalAmount")} icon={<DollarSign className="size-5" />} iconPosition="left" />
      <KpiCard label="Tips Collected" value={currencyTotalsParts(summaryByCurrency, "tipsCollected")} icon={<Lightbulb className="size-5" />} iconPosition="left" />
      <KpiCard label="Processing Fees" value={currencyTotalsParts(summaryByCurrency, "totalFees")} icon={<ReceiptText className="size-5" />} iconPosition="left" />
      <KpiCard label="Net Received" value={currencyTotalsParts(summaryByCurrency, "netCollected")} icon={<Wallet className="size-5" />} iconPosition="left" />
    </section>
  );
};
export default DonationsSummaryCards;
