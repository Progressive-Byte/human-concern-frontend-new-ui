import { Check, Coins, Heart } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";

const CausesSummaryCards = ({ summary, loading }) => {
  const s = summary || {};

  return (
    <section className="hc-kpi-grid">
      {loading ? (
        <>
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
          <Skeleton className="h-[82px] rounded-xl" />
        </>
      ) : (
        <>
          <KpiCard label="Total Causes" value={Number(s.total || 0)} icon={<Heart className="size-5" />} iconPosition="left" />
          <KpiCard label="Enabled" value={Number(s.enabled || 0)} icon={<Check className="size-5" />} iconPosition="left" />
          <KpiCard label="Zakat Eligible" value={Number(s.zakatEligible || 0)} icon={<Coins className="size-5" />} iconPosition="left" />
        </>
      )}
    </section>
  );
}
export default CausesSummaryCards;
