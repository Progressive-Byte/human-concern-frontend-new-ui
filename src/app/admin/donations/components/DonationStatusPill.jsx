"use client";

import { Check, Clock, X } from "lucide-react";
import StatusBadge from "@/app/admin/components/StatusBadge";

function toneFor(status) {
  if (status === "completed" || status === "succeeded") return "success";
  if (status === "processing" || status === "refunded") return "info";
  if (status === "pending") return "warning";
  if (status === "failed") return "danger";
  return "muted";
}

const DonationStatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  const label = key || "—";

  const Icon =
    key === "completed" || key === "succeeded"
      ? Check
      : key === "failed"
        ? X
        : key === "pending" || key === "processing"
          ? Clock
          : null;

  return (
    <StatusBadge tone={toneFor(key)} className="gap-1.5 capitalize">
      {Icon ? <Icon /> : null}
      {label}
    </StatusBadge>
  );
};

export default DonationStatusPill;
