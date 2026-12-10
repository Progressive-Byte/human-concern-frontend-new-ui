"use client";

import { Badge } from "@/components/ui/badge";

const VARIANTS = {
  draft: "outline",
  published: "secondary",
  archived: "outline",
};

const LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

const StatusPill = ({ status }) => {
  const key = String(status || "draft").toLowerCase();
  const label = LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1);

  return <Badge variant={VARIANTS[key] || "outline"}>{label}</Badge>;
};

export default StatusPill;
