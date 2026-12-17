"use client";

import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

import AdminSearchStatusFilter from "@/app/admin/components/AdminSearchStatusFilter";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
];

const CategoriesFilters = (props) => (
  <AdminSearchStatusFilter
    {...props}
    options={STATUS_OPTIONS}
    placeholder="Search categories..."
    ariaLabel="Search categories"
      trailing={<TableColumnPicker tableKey="categories" columns={getTableColumns("categories")} />}
  />
);

export default CategoriesFilters;
