"use client";

import { Check, Clock, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const DonationStatusPill = ({ status }) => {
  const key = String(status || "").toLowerCase();
  const label = key || "—";

  const variant =
    key === "failed"
      ? "destructive"
      : key === "pending" || key === "processing"
        ? "outline"
        : key
          ? "secondary"
          : "outline";

  const Icon =
    key === "completed" || key === "succeeded"
      ? Check
      : key === "failed"
        ? X
        : key === "pending" || key === "processing"
          ? Clock
          : null;

  return (
    <Badge variant={variant} className="gap-1.5 capitalize">
      {Icon ? <Icon /> : null}
      {label}
    </Badge>
  );
};

export default DonationStatusPill;
