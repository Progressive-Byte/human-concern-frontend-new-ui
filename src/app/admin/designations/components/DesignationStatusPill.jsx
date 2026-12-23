"use client";

import StatusBadge from "@/app/admin/components/StatusBadge";

const TONES = {
  active: "success",
  archived: "warning",
};

const DesignationStatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();
  const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";

  return <StatusBadge tone={TONES[s] || "muted"}>{label}</StatusBadge>;
};

export default DesignationStatusPill;
