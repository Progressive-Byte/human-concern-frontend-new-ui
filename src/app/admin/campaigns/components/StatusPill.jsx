import { Badge } from "@/components/ui/badge";

const VARIANTS = {
  draft: "outline",
  published: "secondary",
  archived: "outline",
};

const StatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  const variant = VARIANTS[key] || "outline";
  const label = key || "—";

  return <Badge variant={variant} className="capitalize">{label}</Badge>;
};

export default StatusPill;
