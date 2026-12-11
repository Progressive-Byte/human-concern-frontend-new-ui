"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";

const SchedulesFilters = ({ q, status, onChangeQ, onChangeStatus }) => {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-3">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search by donor name, email, or form..."
          aria-label="Search recurring payments"
          className="pl-9"
        />
      </div>

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "active", label: "Active" },
          { value: "completed", label: "Completed" },
          { value: "cancelled", label: "Cancelled" },
        ]}
        ariaLabel="Filter by status"
        className="w-full md:w-[180px]"
      />
    </div>
  );
};

export default SchedulesFilters;
