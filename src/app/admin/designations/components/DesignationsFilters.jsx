"use client";

import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

import AdminSearchStatusFilter from "@/app/admin/components/AdminSearchStatusFilter";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
];

const DesignationsFilters = (props) => (
  <AdminSearchStatusFilter
    {...props}
    options={STATUS_OPTIONS}
    placeholder="Search designations..."
    ariaLabel="Search designations"
      trailing={<TableColumnPicker tableKey="designations" columns={getTableColumns("designations")} />}
  />
);

export default DesignationsFilters;
