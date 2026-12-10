import { CalendarDays, DollarSign, Megaphone, Users } from "lucide-react";
import { currencyTotalsParts } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SummaryCard({ label, value, icon }) {
  const isList = Array.isArray(value);
  const items = isList ? (value.length ? value : ["—"]) : null;

  return (
    <Card className="hc-animate-fade-up hc-hover-lift min-w-0 gap-0 p-4">
      <div className="flex items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          {isList ? (
            <div className="mt-1.5 flex flex-col gap-0.5" title={items.join(" · ")}>
              {items.map((item, i) => (
                <span key={i} className="text-[15px] font-semibold leading-tight text-foreground">{item}</span>
              ))}
            </div>
          ) : (
            <p className="hc-kpi-value mt-2 font-semibold text-foreground" title={String(value)}>
              {value}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

const CampaignsSummaryCards = ({ summary, summaryByCurrency = [], loading }) => {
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

  const totalCampaigns = Number(summary?.totalCampaigns || 0).toLocaleString();
  const totalRaised = currencyTotalsParts(summaryByCurrency, "totalRaised");
  const totalDonors = Number(summary?.totalDonors || 0).toLocaleString();
  const activeNow = Number(summary?.activeNow || 0).toLocaleString();

  return (
    <section className="hc-kpi-grid">
      <SummaryCard label="Total Campaigns" value={totalCampaigns} icon={<Megaphone className="size-5" />} />
      <SummaryCard label="Total Raised" value={totalRaised} icon={<DollarSign className="size-5" />} />
      <SummaryCard label="Total Donors" value={totalDonors} icon={<Users className="size-5" />} />
      <SummaryCard label="Active Now" value={activeNow} icon={<CalendarDays className="size-5" />} />
    </section>
  );
}

export default CampaignsSummaryCards;
