import { Archive, Check, Gift } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";

const AddOnsSummaryCards = ({ summary, loading }) => {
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
          <KpiCard label="Total Add-Ons" value={Number(s.total || 0)} icon={<Gift className="size-5" />} iconPosition="left" />
          <KpiCard label="Enabled" value={Number(s.enabled || 0)} icon={<Check className="size-5" />} iconPosition="left" />
          <KpiCard label="Archived" value={Number(s.archived || 0)} icon={<Archive className="size-5" />} iconPosition="left" />
        </>
      )}
    </section>
  );
}
export default AddOnsSummaryCards;
