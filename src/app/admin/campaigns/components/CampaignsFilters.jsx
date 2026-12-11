"use client";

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
  />
);

export default CampaignsFilters;
