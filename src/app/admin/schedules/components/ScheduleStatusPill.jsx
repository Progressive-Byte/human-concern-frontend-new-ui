"use client";

import StatusBadge from "@/app/admin/components/StatusBadge";

function toneFor(status) {
  if (status === "active") return "success";
  if (status === "paused") return "warning";
  if (status === "completed") return "info";
  if (status === "failed") return "danger";
  return "muted";
}

const ScheduleStatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  const label = key || "—";
  return <StatusBadge tone={toneFor(key)} className="capitalize">{label}</StatusBadge>;
};

export default ScheduleStatusPill;
