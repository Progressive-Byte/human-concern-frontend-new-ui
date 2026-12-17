"use client";

import { Search } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

const UsersFilters = ({ q, roleId, status, roles, onChangeQ, onChangeRoleId, onChangeStatus }) => {
  const roleOptions = Array.isArray(roles) ? roles : [];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search by name or email..."
          aria-label="Search users"
          className="h-10 pl-9"
        />
      </div>

      <AdminSelect
        value={roleId}
        onChange={(next) => onChangeRoleId?.(next)}
        options={[
          { value: "", label: "All Roles" },
          ...roleOptions.map((role) => ({ value: role.id, label: role.name || role.key })),
        ]}
        ariaLabel="Filter by role"
        className="h-8 w-full sm:w-[180px]"
      />

      <AdminSelect
        value={status}
        onChange={(next) => onChangeStatus?.(next)}
        options={[
          { value: "", label: "All Status" },
          { value: "active", label: "Active" },
          { value: "disabled", label: "Disabled" },
        ]}
        ariaLabel="Filter by status"
        className="h-8 w-full sm:w-[160px]"
      />

      <TableColumnPicker tableKey="users" columns={getTableColumns("users")} className="ml-auto" />
    </div>
  );
};

export default UsersFilters;