"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const TABLE_COLUMNS = [
  { key: "role", label: "Role", index: 1, fixed: true },
  { key: "key", label: "Key", index: 2 },
  { key: "permissions", label: "Permissions", index: 3 },
  { key: "type", label: "Type", index: 4 },
  { key: "actions", label: "Actions", index: 5, fixed: true }
];

const RolesTable = ({ items, loading, onEdit, onDelete }) => {
  const rows = Array.isArray(items) ? items : [];
  const [confirmRole, setConfirmRole] = useState(null);
  const [loadingDelete, setLoadingDelete] = useState(false);

  async function runDelete() {
    if (!confirmRole?.id) return;
    setLoadingDelete(true);
    try {
      await onDelete?.(confirmRole);
    } finally {
      setLoadingDelete(false);
      setConfirmRole(null);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">Roles</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Role permissions decide which areas and actions each user can access.
        </p>
      </div>

      <TableColumnPicker tableKey="roles" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("roles")} min-w-[760px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Role</TableHead>
            <TableHead className={tableHeadClass}>Key</TableHead>
            <TableHead className={tableHeadClass}>Permissions</TableHead>
            <TableHead className={tableHeadClass}>Type</TableHead>
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={5} />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow colSpan={5} title="No roles found" description="Create a role to get started." />
          ) : (
            rows.map((role) => (
              <TableRow key={role?.id || role?.key} className="group hover:bg-muted/50">
                <TableCell className="h-11 max-w-[260px] px-4 py-0">
                  <div className="truncate font-medium text-foreground" title={role?.name || ""}>
                    {role?.name || "—"}
                  </div>
                </TableCell>
                <TableCell className="h-11 px-4 py-0 font-mono text-xs text-muted-foreground">{role?.key || "—"}</TableCell>
                <TableCell className="h-11 px-4 py-0 text-muted-foreground">
                  {Array.isArray(role?.permissionKeys) ? role.permissionKeys.length : 0}
                </TableCell>
                <TableCell className="h-11 px-4 py-0">
                  <Badge
                    variant="outline"
                    className={
                      role?.isSystem
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-border bg-muted text-muted-foreground"
                    }
                  >
                    {role?.isSystem ? "System" : "Custom"}
                  </Badge>
                </TableCell>
                <AdminTableActionCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Actions for ${role?.name || "role"}`}
                      className={buttonVariants({
                        variant: "ghost",
                        size: "icon-sm",
                        className: "size-7 text-muted-foreground",
                      })}
                    >
                      <MoreHorizontal className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[190px]">
                      <DropdownMenuItem onClick={() => onEdit?.(role)}>
                        {role?.isSystem ? "View" : "Edit"}
                      </DropdownMenuItem>
                      {!role?.isSystem ? (
                        <DropdownMenuItem variant="destructive" onClick={() => setConfirmRole(role)}>
                          Delete
                        </DropdownMenuItem>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </AdminTableActionCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={Boolean(confirmRole)}
        title="Delete role?"
        description={
          confirmRole
            ? `"${confirmRole.name || confirmRole.key}" will be removed. Roles assigned to users cannot be deleted.`
            : ""
        }
        confirmText="Delete"
        loading={loadingDelete}
        onClose={() => setConfirmRole(null)}
        onConfirm={runDelete}
      />
    </div>
  );
};

export default RolesTable;
