"use client";

import { Search, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "status:asc", label: "Status A–Z" },
  { value: "status:desc", label: "Status Z–A" },
];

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
  hasActiveFilters = false,
  onClearFilters,
}) => {
  const campaignRows = Array.isArray(campaigns) ? campaigns : [];
  const sortValue = `${sort || "createdAt"}:${order || "desc"}`;

  function handleSortChange(value) {
    const [nextSort, nextOrder] = String(value || "createdAt:desc").split(":");
    onChangeSort?.(nextSort || "createdAt");
    onChangeOrder?.(nextOrder || "desc");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[280px]">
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
            { value: "", label: "All statuses" },
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
            { value: "archived", label: "Archived" },
          ]}
          ariaLabel="Form status"
          className="h-8 w-full sm:w-[145px]"
        />

        <AdminSelect
          value={formKind}
          onChange={(next) => onChangeFormKind(next)}
          options={[
            { value: "", label: "All types" },
            { value: "complex", label: "Complex" },
            { value: "simple", label: "Simple" },
          ]}
          ariaLabel="Form type"
          className="h-8 w-full sm:w-[130px]"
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
            ariaLabel="Campaign"
            className="h-8 w-full sm:w-[180px]"
          />
        ) : null}

      {hasActiveFilters && onClearFilters ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          className="h-8 gap-1.5 px-2.5 text-muted-foreground"
        >
          <X className="size-3.5" />
          Clear filters
        </Button>
      ) : null}

      <AdminSelect
        value={sortValue}
        onChange={handleSortChange}
        options={SORT_OPTIONS}
        ariaLabel="Sort forms"
        className="h-8 w-[150px]"
      />
      {showColumnPicker ? (
        <TableColumnPicker tableKey="forms" columns={getTableColumns("forms")} />
      ) : null}
    </div>
  );
};

export default FormsFilters;
