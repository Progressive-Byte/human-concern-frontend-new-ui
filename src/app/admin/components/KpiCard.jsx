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
          <span key={i} className="text-[15px] font-semibold leading-tight text-foreground">
            {item}
          </span>
        ))}
      </div>
    );
  }

  return (
    <p className="hc-kpi-value mt-2 font-semibold text-foreground" title={String(value)}>
      {value}
    </p>
  );
}

const KpiCard = ({ label, value, icon, iconPosition = "right" }) => {
  const iconWrapClass =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground";
  const cardClass = "group hc-animate-fade-up hc-hover-lift min-w-0 gap-0 p-4";

  if (iconPosition === "left") {
    return (
      <Card className={cardClass}>
        <div className="flex items-center gap-3">
          <div className={iconWrapClass}>{icon}</div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{label}</p>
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
          <p className="text-xs text-muted-foreground">{label}</p>
          <KpiValue value={value} />
        </div>

        <div className={iconWrapClass}>{icon}</div>
      </div>
    </Card>
  );
}

export default KpiCard
