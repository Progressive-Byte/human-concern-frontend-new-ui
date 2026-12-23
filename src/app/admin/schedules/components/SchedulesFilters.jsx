"use client";

import { Search, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const SchedulesFilters = ({
  q,
  status,
  hasActiveFilters = false,
  onChangeQ,
  onChangeStatus,
  onClearFilters,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(event) => onChangeQ?.(event.target.value)}
          placeholder="Search donor name, email, or form..."
          aria-label="Search recurring payments"
          className="h-8 pl-9"
        />
      </div>

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={STATUS_OPTIONS}
        ariaLabel="Status"
        className="h-8 w-full sm:w-[150px]"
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

    <TableColumnPicker tableKey="schedules" columns={getTableColumns("schedules")} />
  </div>
);

export default SchedulesFilters;
