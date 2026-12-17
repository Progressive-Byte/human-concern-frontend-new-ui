"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import RoleBadge from "./RoleBadge";
import UserRowActions from "./UserRowActions";
import UserStatusPill from "./UserStatusPill";

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const TABLE_COLUMNS = [
  { key: "name", label: "Name", index: 1, fixed: true },
  { key: "email", label: "Email", index: 2 },
  { key: "roles", label: "Roles", index: 3 },
  { key: "status", label: "Status", index: 4 },
  { key: "lastLogin", label: "Last Login", index: 5 },
  { key: "actions", label: "Actions", index: 6, fixed: true }
];

const UsersTable = ({ items, loading, pagination, onPrevPage, onNextPage, onEdit, onResetPassword, onSetStatus }) => {
  const rows = Array.isArray(items) ? items : [];
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  return (
    <div className="space-y-4">
      <TableColumnPicker tableKey="users" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("users")} min-w-[980px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Name</TableHead>
            <TableHead className={tableHeadClass}>Email</TableHead>
            <TableHead className={tableHeadClass}>Roles</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <TableHead className={tableHeadClass}>Last Login</TableHead>
            <AdminTableActionHead />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={6} height="h-12" />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow
              colSpan={6}
              title="No system users found"
              description="No system users match these filters."
            />
          ) : (
            rows.map((item) => (
              <TableRow key={item?.id || item?.email} className="group hover:bg-muted/50">
                <TableCell className="h-12 max-w-[220px] px-4 py-0">
                  <div className="truncate font-medium text-foreground" title={item?.name || ""}>
                    {item?.name || "—"}
                  </div>
                </TableCell>

                <TableCell className="h-12 max-w-[260px] px-4 py-0 text-muted-foreground">
                  <div className="truncate" title={item?.email || ""}>{item?.email || "—"}</div>
                </TableCell>

                <TableCell className="h-12 px-4 py-0">
                  {item?.roles?.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {item.roles.map((role) => (
                        <RoleBadge key={role.id || role.key} role={role} />
                      ))}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">No roles</span>
                  )}
                </TableCell>

                <TableCell className="h-12 px-4 py-0">
                  <UserStatusPill status={item?.status} />
                </TableCell>

                <TableCell className="h-12 px-4 py-0 text-muted-foreground">{formatDateTime(item?.lastLoginAt)}</TableCell>

                <AdminTableActionCell height="h-12">
                  <UserRowActions
                    item={item}
                    onEdit={onEdit}
                    onResetPassword={onResetPassword}
                    onSetStatus={onSetStatus}
                  />
                </AdminTableActionCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <AdminTablePagination page={page} totalPages={totalPages} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </div>
  );
};

export default UsersTable;
