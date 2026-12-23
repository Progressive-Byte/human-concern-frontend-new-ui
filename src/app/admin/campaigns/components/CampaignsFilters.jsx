"use client";

import { Search, X } from "lucide-react";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "ended", label: "Ended" },
  { value: "archived", label: "Archived" },
];

const CampaignsFilters = ({
  q,
  status,
  onChangeQ,
  onChangeStatus,
  hasActiveFilters = false,
  onClearFilters,
}) => (
  <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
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

      <FilterSelectPill
        label="Status"
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={STATUS_OPTIONS}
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
    </div>

    <div className="flex shrink-0 items-center gap-2">
      <TableColumnPicker tableKey="campaigns" columns={getTableColumns("campaigns")} />
    </div>
  </div>
);

export default CampaignsFilters;
