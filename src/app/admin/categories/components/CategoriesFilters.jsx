"use client";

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
  />
);

export default CategoriesFilters;
