import { Badge } from "@/components/ui/badge";

const COLORS = {
  draft: "border-border bg-muted text-muted-foreground",
  published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  archived: "border-border bg-muted text-muted-foreground",
};

const StatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  const label = key || "—";

  return (
    <Badge variant="outline" className={`capitalize ${COLORS[key] || COLORS.draft}`}>
      {label}
    </Badge>
  );
};

export default StatusPill;
