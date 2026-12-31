"use client";

import { Search, X } from "lucide-react";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FilterMultiSelectPill from "@/app/admin/finance/analytics/FilterMultiSelectPill";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CampaignsMoreFilters from "./CampaignsMoreFilters";

const MOBILE_SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "status:asc", label: "Status A–Z" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "ended", label: "Ended" },
  { value: "archived", label: "Archived" },
];

const toList = (value) => String(value || "").split(",").filter(Boolean);

const CampaignsFilters = ({
  q,
  status,
  onChangeQ,
  onChangeStatus,
  filters,
  designationOptions = [],
  causeOptions = [],
  onChangeFilters,
  hasActiveFilters = false,
  onClearFilters,
  sort = "createdAt",
  order = "desc",
  onSortChange,
}) => (
  <div className="flex flex-wrap items-center gap-2">
    <div className="relative w-full sm:w-[280px]">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        onChange={(event) => onChangeQ?.(event.target.value)}
        placeholder="Search campaigns..."
        aria-label="Search campaigns"
        className="h-8 pl-9"
      />
    </div>

    <div className="grid w-full grid-cols-2 gap-2 sm:hidden">
      <div className="space-y-1">
        <span className="text-xs text-muted-foreground">Status</span>
        <AdminSelect
          value={status}
          onChange={(next) => onChangeStatus?.(next)}
          options={STATUS_OPTIONS}
          ariaLabel="Status"
          className="h-8 w-full text-xs"
        />
      </div>
      <div className="space-y-1">
        <span className="text-xs text-muted-foreground">Sort</span>
        <AdminSelect
          value={`${sort}:${order}`}
          onChange={(next) => {
            const [field, dir] = String(next || "").split(":");
            if (field && dir) onSortChange?.(field, dir);
          }}
          options={MOBILE_SORT_OPTIONS}
          ariaLabel="Sort campaigns"
          className="h-8 w-full text-xs"
        />
      </div>
    </div>

    <div className="hidden sm:inline-flex">
      <FilterSelectPill
        label="Status"
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={STATUS_OPTIONS}
      />
    </div>

    {designationOptions.length ? (
      <div className="hidden sm:inline-flex">
        <FilterMultiSelectPill
          label="Designation"
          values={toList(filters.designationId)}
          options={designationOptions}
          allOptionLabel="All designations"
          onChange={(next) => onChangeFilters?.({ designationId: next.join(",") })}
        />
      </div>
    ) : null}

    {causeOptions.length ? (
      <div className="hidden sm:inline-flex">
        <FilterMultiSelectPill
          label="Cause"
          values={toList(filters.causeId)}
          options={causeOptions}
          allOptionLabel="All causes"
          onChange={(next) => onChangeFilters?.({ causeId: next.join(",") })}
        />
      </div>
    ) : null}

    <CampaignsMoreFilters
      filters={filters}
      designationOptions={designationOptions}
      causeOptions={causeOptions}
      onChange={onChangeFilters}
    />

    {hasActiveFilters ? (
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

    <div className="ml-auto hidden items-center gap-2 sm:flex">
      <TableColumnPicker tableKey="campaigns" columns={getTableColumns("campaigns")} />
    </div>
  </div>
);

export default CampaignsFilters;
