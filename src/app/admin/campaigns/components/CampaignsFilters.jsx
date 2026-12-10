"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";

const CampaignsFilters = ({ q, status, onChangeQ, onChangeStatus }) => {
  return (
    <div className="hc-animate-fade-up flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ(e.target.value)}
          placeholder="Search campaigns..."
          className="pl-9"
        />
      </div>

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "draft", label: "Draft" },
          { value: "published", label: "Published" },
          { value: "ended", label: "Ended" },
          { value: "archived", label: "Archived" },
        ]}
        className="w-full md:w-[180px]"
      />
    </div>
  );
}

export default CampaignsFilters;
