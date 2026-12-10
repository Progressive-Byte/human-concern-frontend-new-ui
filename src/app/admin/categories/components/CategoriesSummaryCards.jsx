import { Check, Minus, Tag } from "lucide-react";
import KpiCard from "@/app/admin/components/KpiCard";
import { Skeleton } from "@/components/ui/skeleton";

const CategoriesSummaryCards = ({ summary, loading }) => {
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
          <KpiCard label="Total Categories" value={Number(s.total || 0)} icon={<Tag className="size-5" />} iconPosition="left" />
          <KpiCard label="Active" value={Number(s.active || 0)} icon={<Check className="size-5" />} iconPosition="left" />
          <KpiCard label="Archived" value={Number(s.archived || 0)} icon={<Minus className="size-5" />} iconPosition="left" />
        </>
      )}
    </section>
  );
}
export default CategoriesSummaryCards;
