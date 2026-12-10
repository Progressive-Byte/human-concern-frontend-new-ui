import { Card } from "@/components/ui/card";

/*
  A money total can span several currencies (e.g. USD and CAD). Stacking them on their own lines
  keeps every figure readable instead of one long line that the card would cut off.
*/
function KpiValue({ value }) {
  if (Array.isArray(value)) {
    const items = value.length ? value : ["—"];
    return (
      <div className="mt-1.5 flex flex-col gap-0.5" title={items.join(" · ")}>
        {items.map((item, i) => (
          <span key={i} className="text-[15px] font-semibold leading-tight text-[#111827]">
            {item}
          </span>
        ))}
      </div>
    );
  }

  return (
    <p className="hc-kpi-value mt-2 font-semibold text-[#111827]" title={String(value)}>
      {value}
    </p>
  );
}

const KpiCard = ({ label, value, icon, iconPosition = "right" }) => {
  const iconWrapClass =
    "hc-admin-brand-soft hc-admin-brand-text hc-admin-brand-soft-hover flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-200";
  const cardClass =
    "group hc-admin-brand-border-hover hc-animate-fade-up hc-hover-lift min-w-0 gap-0 overflow-hidden rounded-2xl border border-solid border-[#E5E7EB] bg-[#FAFAFA] p-4 shadow-none hover:bg-white";

  if (iconPosition === "left") {
    return (
      <Card className={cardClass}>
        <div className="flex items-center gap-3">
          <div className={iconWrapClass}>{icon}</div>
          <div className="min-w-0">
            <p className="text-[12px] text-[#6B7280]">{label}</p>
            <KpiValue value={value} />
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] text-[#6B7280]">{label}</p>
          <KpiValue value={value} />
        </div>

        <div className={iconWrapClass}>{icon}</div>
      </div>
    </Card>
  );
}

export default KpiCard
