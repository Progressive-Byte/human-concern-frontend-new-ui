import { DollarSign, Repeat, UserCheck, Users } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

const DonorsSummaryCards = ({ summary = {}, loading = false }) => {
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
      <KpiCard
        label="Total Donors"
        value={Number(s.totalDonors || 0)}
        icon={<Users className="size-5" />}
        iconPosition="left"
      />
      <KpiCard
        label="Active Donors"
        value={Number(s.activeDonors || 0)}
        icon={<UserCheck className="size-5" />}
        iconPosition="left"
      />
      <KpiCard
        label="Recurring Donors"
        value={Number(s.recurringDonors || 0)}
        icon={<Repeat className="size-5" />}
        iconPosition="left"
      />
      <KpiCard
        label="Total Donated"
        value={formatCurrency(Number(s.totalDonated || 0))}
        icon={<DollarSign className="size-5" />}
        iconPosition="left"
      />
    </section>
  );
};
export default DonorsSummaryCards;
