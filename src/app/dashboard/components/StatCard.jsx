import { Card } from "@/components/ui/card";

const StatCard = ({ label, value, hint, icon: Icon }) => (
  <Card className="min-w-0 gap-0 p-4 transition-shadow hover:shadow-sm">
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-foreground">{value}</p>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {Icon ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground">
          <Icon className="size-4" />
        </span>
      ) : null}
    </div>
  </Card>
);

export default StatCard;
