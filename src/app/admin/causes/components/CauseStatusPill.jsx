import { Badge } from "@/components/ui/badge";

const CauseStatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();

  const variant = s === "published" || s === "active" ? "secondary" : "outline";
  const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";

  return <Badge variant={variant}>{label}</Badge>;
};

export default CauseStatusPill;
