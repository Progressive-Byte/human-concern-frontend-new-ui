"use client";

import StatusBadge from "@/app/admin/components/StatusBadge";

function toneFor(status) {
  if (status === "active") return "success";
  if (status === "completed") return "info";
  if (status === "cancelled") return "danger";
  return "muted";
}

const ScheduleStatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  if (!key) return null;
  return <StatusBadge tone={toneFor(key)} className="capitalize">{key}</StatusBadge>;
};

export default ScheduleStatusPill;
