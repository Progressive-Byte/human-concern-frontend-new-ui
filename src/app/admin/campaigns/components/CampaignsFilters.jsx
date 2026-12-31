"use client";

import { Search, X } from "lucide-react";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CampaignsCreatedFilter from "./CampaignsCreatedFilter";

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

const GOAL_OPTIONS = [
  { value: "", label: "Any goal" },
  { value: "none", label: "No goal" },
  { value: "in_progress", label: "In progress" },
  { value: "reached", label: "Reached" },
];

const CampaignsFilters = ({
  q,
  status,
  onChangeQ,
  onChangeStatus,
  filters,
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

    <FilterSelectPill
      label="Goal"
      value={filters.goal}
      onChange={(next) => onChangeFilters?.({ goal: next })}
      options={GOAL_OPTIONS}
    />

    <CampaignsCreatedFilter from={filters.createdFrom} to={filters.createdTo} onChange={onChangeFilters} />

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
