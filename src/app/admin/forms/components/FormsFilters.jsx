"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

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
  showCampaignFilter = true,
  showColumnPicker = true,
}) => {
  const campaignRows = Array.isArray(campaigns) ? campaigns : [];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ(e.target.value)}
          placeholder="Search forms..."
          aria-label="Search forms"
          className="h-8 pl-9"
        />
      </div>
      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "draft", label: "Draft" },
          { value: "published", label: "Published" },
          { value: "archived", label: "Archived" },
        ]}
        className="h-8 w-full sm:w-[150px]"
      />

      <AdminSelect
        value={formKind}
        onChange={(next) => onChangeFormKind(next)}
        options={[
          { value: "", label: "All Types" },
          { value: "complex", label: "Complex" },
          { value: "simple", label: "Simple" },
        ]}
        className="h-8 w-full sm:w-[140px]"
      />

      {showCampaignFilter ? (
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
          className="h-8 w-full sm:w-[200px]"
        />
      ) : null}

      <AdminSelect
        value={sort}
        onChange={(next) => onChangeSort(next)}
        options={[
          { value: "createdAt", label: "Sort: Created" },
          { value: "name", label: "Sort: Name" },
          { value: "status", label: "Sort: Status" },
        ]}
        className="h-8 w-full sm:w-[160px]"
      />

      <AdminSelect
        value={order}
        onChange={(next) => onChangeOrder(next)}
        options={[
          { value: "desc", label: "Order: Desc" },
          { value: "asc", label: "Order: Asc" },
        ]}
        className="h-8 w-full sm:w-[150px]"
      />

      {showColumnPicker ? (
        <TableColumnPicker tableKey="forms" columns={getTableColumns("forms")} className="ml-auto" />
      ) : null}
    </div>
  );
};

export default FormsFilters;