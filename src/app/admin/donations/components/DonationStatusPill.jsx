"use client";

import { Check, Clock, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const COLORS = {
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  succeeded: "border-emerald-200 bg-emerald-50 text-emerald-700",
  processing: "border-indigo-200 bg-indigo-50 text-indigo-700",
  refunded: "border-indigo-200 bg-indigo-50 text-indigo-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  failed: "border-red-200 bg-red-50 text-red-700",
};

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
    <Badge
      variant="outline"
      className={`gap-1.5 capitalize ${COLORS[key] || "border-border bg-muted text-muted-foreground"}`}
    >
      {Icon ? <Icon /> : null}
      {label}
    </Badge>
  );
};

export default DonationStatusPill;
