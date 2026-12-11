"use client";

import { CheckCircle2, DollarSign, Repeat, Users } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";
import { currencyTotalsParts } from "@/utils/helpers";

const SchedulesSummaryCards = ({ summary = {}, summaryByCurrency = [], loading = false }) => {
  const s = summary || {};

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
      <KpiCard label="Total Recurring" value={Number(s.totalSchedules || 0)} icon={<Repeat className="size-5" />} iconPosition="left" />
      <KpiCard label="Active" value={Number(s.activeSchedules || 0)} icon={<CheckCircle2 className="size-5" />} iconPosition="left" />
      <KpiCard label="Est. Monthly Value" value={currencyTotalsParts(summaryByCurrency, "estMonthlyValue")} icon={<DollarSign className="size-5" />} iconPosition="left" />
      <KpiCard label="Unique Donors" value={Number(s.uniqueDonors || 0)} icon={<Users className="size-5" />} iconPosition="left" />
    </section>
  );
};

export default SchedulesSummaryCards;
