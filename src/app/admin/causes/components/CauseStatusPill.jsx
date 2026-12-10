import { Badge } from "@/components/ui/badge";

const COLORS = {
  published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  draft: "border-border bg-muted text-muted-foreground",
  archived: "border-amber-200 bg-amber-50 text-amber-700",
};

const CauseStatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();
  const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";

  return (
    <Badge variant="outline" className={COLORS[s] || "border-border bg-muted text-muted-foreground"}>
      {label}
    </Badge>
  );
};

export default CauseStatusPill;
