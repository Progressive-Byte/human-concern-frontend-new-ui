"use client";

import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

import AdminSearchStatusFilter from "@/app/admin/components/AdminSearchStatusFilter";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const DonorsFilters = (props) => (
  <AdminSearchStatusFilter
    {...props}
    options={STATUS_OPTIONS}
    placeholder="Search by name or email..."
    ariaLabel="Search donors"
      trailing={<TableColumnPicker tableKey="donors" columns={getTableColumns("donors")} />}
  />
);

export default DonorsFilters;
