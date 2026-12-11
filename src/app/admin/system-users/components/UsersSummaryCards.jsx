import { Ban, CheckCircle2, Users } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";

const UsersSummaryCards = ({ summary, loading }) => {
  const s = summary || {};

  if (loading) {
    return (
      <section className="hc-kpi-grid">
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
        <Skeleton className="h-[82px] rounded-xl" />
      </section>
    );
  }

  return (
    <section className="hc-kpi-grid">
      <KpiCard label="Total Users" value={Number(s.total || 0)} icon={<Users className="size-5" />} iconPosition="left" />
      <KpiCard label="Active" value={Number(s.active || 0)} icon={<CheckCircle2 className="size-5" />} iconPosition="left" />
      <KpiCard label="Disabled" value={Number(s.disabled || 0)} icon={<Ban className="size-5" />} iconPosition="left" />
    </section>
  );
};

export default UsersSummaryCards;
