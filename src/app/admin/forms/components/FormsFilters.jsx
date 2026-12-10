"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";

const FormsFilters = ({
  q,
  status,
  formKind,
  campaignId,
  sort,
  order,
  campaigns = [],
  onChangeQ,
  onChangeStatus,
  onChangeFormKind,
  onChangeCampaignId,
  onChangeSort,
  onChangeOrder,
}) => {
  const campaignRows = Array.isArray(campaigns) ? campaigns : [];

  return (
    <div className="hc-animate-fade-up flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ(e.target.value)}
          placeholder="Search forms..."
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <AdminSelect
          value={status}
          onChange={(next) => onChangeStatus(next)}
          options={[
            { value: "", label: "All Status" },
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
            { value: "archived", label: "Archived" },
          ]}
          className="w-full"
        />

        <AdminSelect
          value={formKind}
          onChange={(next) => onChangeFormKind(next)}
          options={[
            { value: "", label: "All Types" },
            { value: "complex", label: "Complex" },
            { value: "simple", label: "Simple" },
          ]}
          className="w-full"
        />

        <AdminSelect
          value={campaignId}
          onChange={(next) => onChangeCampaignId(next)}
          options={[
            { value: "", label: "All Campaigns" },
            ...campaignRows.map((c) => ({
              value: c?.id || c?._id || "",
              label: c?.name || c?.slug || "—",
            })),
          ]}
          className="w-full"
        />

        <AdminSelect
          value={sort}
          onChange={(next) => onChangeSort(next)}
          options={[
            { value: "createdAt", label: "Sort: Created" },
            { value: "name", label: "Sort: Name" },
            { value: "status", label: "Sort: Status" },
          ]}
          className="w-full"
        />

        <AdminSelect
          value={order}
          onChange={(next) => onChangeOrder(next)}
          options={[
            { value: "desc", label: "Order: Desc" },
            { value: "asc", label: "Order: Asc" },
          ]}
          className="w-full"
        />
      </div>
    </div>
  );
}
export default FormsFilters;
