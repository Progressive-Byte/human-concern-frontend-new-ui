import StatusBadge from "@/app/admin/components/StatusBadge";

const DonorStatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();
  const tone = s === "active" ? "success" : "muted";
  const label = s === "inactive" ? "Suspended" : s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";

  return <StatusBadge tone={tone}>{label}</StatusBadge>;
};

export default DonorStatusPill;
