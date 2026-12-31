"use client";

import { Search, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import FormsMoreFilters from "./FormsMoreFilters";

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "status:asc", label: "Status A–Z" },
  { value: "status:desc", label: "Status Z–A" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const FORM_KIND_OPTIONS = [
  { value: "", label: "All types" },
  { value: "complex", label: "Complex" },
  { value: "simple", label: "Simple" },
];

const FormsFilters = ({
  q,
  status,
  formKind,
  campaignId,
  designationId,
  causeId,
  zakat,
  sort,
  order,
  campaigns = [],
  onChangeQ,
  onChangeStatus,
  onChangeFormKind,
  onChangeCampaignId,
  onChangeContentFilters,
  onChangeSort,
  onChangeOrder,
  showCampaignFilter = true,
  showColumnPicker = true,
  hasActiveFilters = false,
  onClearFilters,
  mobileTrailing = null,
}) => {
  const campaignRows = Array.isArray(campaigns) ? campaigns : [];
  const sortValue = `${sort || "createdAt"}:${order || "desc"}`;

  function handleSortChange(value) {
    const [nextSort, nextOrder] = String(value || "createdAt:desc").split(":");
    onChangeSort?.(nextSort || "createdAt");
    onChangeOrder?.(nextOrder || "desc");
  }

  const campaignOptions = campaignRows.map((c) => ({
    value: c?.id || c?._id || "",
    label: c?.name || c?.slug || "—",
  }));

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

      <div className="grid w-full grid-cols-2 gap-2 sm:hidden">
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">Status</span>
          <AdminSelect
            value={status}
            onChange={(next) => onChangeStatus(next)}
            options={STATUS_OPTIONS}
            ariaLabel="Form status"
            className="h-8 w-full text-xs"
          />
        </div>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">Form type</span>
          <AdminSelect
            value={formKind}
            onChange={(next) => onChangeFormKind(next)}
            options={FORM_KIND_OPTIONS}
            ariaLabel="Form type"
            className="h-8 w-full text-xs"
          />
        </div>
        {showCampaignFilter ? (
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">Campaign</span>
            <AdminSelect
              value={campaignId}
              onChange={(next) => onChangeCampaignId(next)}
              options={[{ value: "", label: "All Campaigns" }, ...campaignOptions]}
              ariaLabel="Campaign"
              className="h-8 w-full text-xs"
            />
          </div>
        ) : null}
        <div className={`space-y-1 ${!showCampaignFilter && !mobileTrailing ? "col-span-2" : ""}`}>
          <span className="text-xs text-muted-foreground">Sort</span>
          <AdminSelect
            value={sortValue}
            onChange={handleSortChange}
            options={SORT_OPTIONS}
            ariaLabel="Sort forms"
            className="h-8 w-full text-xs"
          />
        </div>
        {mobileTrailing ? (
          <div className="space-y-1">
            <span className="block text-xs text-transparent" aria-hidden="true">
              Action
            </span>
            {mobileTrailing}
          </div>
        ) : null}
      </div>

      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        <AdminSelect
          value={status}
          onChange={(next) => onChangeStatus(next)}
          options={STATUS_OPTIONS}
          ariaLabel="Form status"
          className="h-8 w-[145px]"
        />

        <AdminSelect
          value={formKind}
          onChange={(next) => onChangeFormKind(next)}
          options={FORM_KIND_OPTIONS}
          ariaLabel="Form type"
          className="h-8 w-[130px]"
        />

        {showCampaignFilter ? (
          <AdminSelect
            value={campaignId}
            onChange={(next) => onChangeCampaignId(next)}
            options={[{ value: "", label: "All Campaigns" }, ...campaignOptions]}
            ariaLabel="Campaign"
            className="h-8 w-[180px]"
          />
        ) : null}

        <AdminSelect
          value={sortValue}
          onChange={handleSortChange}
          options={SORT_OPTIONS}
          ariaLabel="Sort forms"
          className="h-8 w-[150px]"
        />
      </div>

      <FormsMoreFilters
        designationId={designationId}
        causeId={causeId}
        zakat={zakat}
        onChange={onChangeContentFilters}
      />

      {showColumnPicker ? (
        <div className="hidden sm:block">
          <TableColumnPicker tableKey="forms" columns={getTableColumns("forms")} />
        </div>
      ) : null}

      {hasActiveFilters && onClearFilters ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          className="h-8 w-full gap-1.5 px-2.5 text-muted-foreground sm:w-auto"
        >
          <X className="size-3.5" />
          Clear filters
        </Button>
      ) : null}
    </div>
  );
};

export default FormsFilters;
