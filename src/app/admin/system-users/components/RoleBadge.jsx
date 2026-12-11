import { Badge } from "@/components/ui/badge";

const RoleBadge = ({ role }) => {
  const label = String(role?.name || role?.key || "").trim() || "—";
  const privileged = String(role?.key || "").toLowerCase() === "super-admin";

  return (
    <Badge
      variant="outline"
      className={
        privileged
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-border bg-muted text-muted-foreground"
      }
    >
      {label}
    </Badge>
  );
};

export default RoleBadge;
