"use client";

import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

import AdminSearchStatusFilter from "@/app/admin/components/AdminSearchStatusFilter";

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "ended", label: "Ended" },
  { value: "archived", label: "Archived" },
];

const CampaignsFilters = (props) => (
  <AdminSearchStatusFilter
    {...props}
    options={STATUS_OPTIONS}
    placeholder="Search campaigns..."
    ariaLabel="Search campaigns"
      trailing={<TableColumnPicker tableKey="campaigns" columns={getTableColumns("campaigns")} />}
  />
);

export default CampaignsFilters;
