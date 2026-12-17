"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

const ObjectivesFilters = ({
  q,
  status,
  ramadanOnly,
  onChangeQ,
  onChangeStatus,
  onChangeRamadanOnly,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search objectives..."
          aria-label="Search objectives"
          className="h-10 pl-9"
        />
      </div>

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
        ]}
        className="h-8 w-full sm:w-[150px]"
      />

      <AdminSelect
        value={ramadanOnly}
        onChange={(next) => onChangeRamadanOnly?.(next)}
        options={[
          { value: "", label: "Ramadan: All" },
          { value: "true", label: "Ramadan Only" },
          { value: "false", label: "Not Ramadan" },
        ]}
        className="h-8 w-full sm:w-[170px]"
      />

      <TableColumnPicker tableKey="objectives" columns={getTableColumns("objectives")} className="ml-auto" />
    </div>
  );
};

export default ObjectivesFilters;