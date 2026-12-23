"use client";

import StatusBadge from "@/app/admin/components/StatusBadge";

const TONES = {
  draft: "muted",
  published: "success",
  archived: "warning",
};

const LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const StatusPill = ({ status }) => {
  const key = String(status || "draft").toLowerCase();
  const label = LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);

  return <StatusBadge tone={TONES[key] || "muted"}>{label}</StatusBadge>;
};

export default StatusPill;
