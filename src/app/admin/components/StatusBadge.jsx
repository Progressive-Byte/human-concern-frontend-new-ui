import { Badge } from "@/components/ui/badge";

const TONES = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-indigo-200 bg-indigo-50 text-indigo-700",
  muted: "border-border bg-muted text-muted-foreground",
};

const StatusBadge = ({ tone = "muted", className = "", children }) => {
  return (
    <Badge variant="outline" className={`${TONES[tone] || TONES.muted} ${className}`}>
      {children}
    </Badge>
  );
};

export default StatusBadge;
