"use client";

import { CreditCard, DollarSign, Tag, Users } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";

const FundBreakdownSummaryCards = ({ summary, loading, formatAmount }) => {
  const s = summary || {};
  const totals = Array.isArray(s.totalsByCurrency) ? s.totalsByCurrency : [];
  const fmt = typeof formatAmount === "function" ? formatAmount : (v) => String(v ?? "");

  // One figure per currency, like the transactions page: USD and EUR must never be added together.
  const totalReceivedParts = totals
    .map((row) => ({ currency: String(row?.currency || "USD"), amount: Number(row?.amount || 0) }))
    .filter((row) => row.amount !== 0)
    .map((row) => fmt(row.amount, row.currency));
  const totalReceived = totalReceivedParts.length ? totalReceivedParts : [fmt(0, "USD")];

  if (loading) {
    return (
      <section className="hc-kpi-grid">
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
      </section>
    );
  }

  return (
    <section className="hc-kpi-grid">
      <KpiCard label="Total Received" value={totalReceived} icon={<DollarSign className="size-5" />} iconPosition="left" />
      <KpiCard label="Funds" value={Number(s.funds || 0)} icon={<Tag className="size-5" />} iconPosition="left" />
      <KpiCard label="Payments" value={Number(s.payments || 0)} icon={<CreditCard className="size-5" />} iconPosition="left" />
      <KpiCard label="Unique Donors" value={Number(s.uniqueDonors || 0)} icon={<Users className="size-5" />} iconPosition="left" />
    </section>
  );
};

export default FundBreakdownSummaryCards;
