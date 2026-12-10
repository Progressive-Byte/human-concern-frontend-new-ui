"use client";

import { Badge } from "@/components/ui/badge";

const COLORS = {
  draft: "border-border bg-muted text-muted-foreground",
  published: "border-emerald-200 bg-emerald-50 text-emerald-700",
  archived: "border-amber-200 bg-amber-50 text-amber-700",
};

const LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const StatusPill = ({ status }) => {
  const key = String(status || "draft").toLowerCase();
  const label = LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);

  return (
    <Badge variant="outline" className={COLORS[key] || COLORS.draft}>
      {label}
    </Badge>
  );
};

export default StatusPill;
