"use client";

import { X } from "lucide-react";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import AdminSearchStatusFilter from "@/app/admin/components/AdminSearchStatusFilter";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Suspended" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "user", label: "Registered" },
  { value: "guest", label: "Guest" },
];

const DonorsFilters = ({
  q,
  status,
  type,
  hasActiveFilters = false,
  onChangeQ,
  onChangeStatus,
  onChangeType,
  onClearFilters,
}) => (
  <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
    <div className="flex flex-wrap items-center gap-2">
      <AdminSearchStatusFilter
        q={q}
        status={status}
        onChangeQ={onChangeQ}
        onChangeStatus={onChangeStatus}
        options={STATUS_OPTIONS}
        placeholder="Search by name or email..."
        ariaLabel="Search donors"
      />
      <FilterSelectPill
        label="Type"
        value={type || ""}
        onChange={(next) => onChangeType?.(next)}
        options={TYPE_OPTIONS}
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
      <TableColumnPicker tableKey="donors" columns={getTableColumns("donors")} />
    </div>
  </div>
);

export default DonorsFilters;
