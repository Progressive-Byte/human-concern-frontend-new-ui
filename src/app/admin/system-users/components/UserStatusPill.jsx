import StatusBadge from "@/app/admin/components/StatusBadge";

const UserStatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();
  const tone = s === "active" ? "success" : s === "disabled" ? "danger" : "muted";
  const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";

  return <StatusBadge tone={tone}>{label}</StatusBadge>;
};

export default UserStatusPill;
