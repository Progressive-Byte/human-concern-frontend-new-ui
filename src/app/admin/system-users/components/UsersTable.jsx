"use client";

import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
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

function SkeletonRows() {
  return (
    <div className="space-y-3 px-5 py-4">
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
      <Skeleton className="h-10 rounded-lg" />
    </div>
  );
}

const UsersTable = ({ items, loading, pagination, onPrevPage, onNextPage, onEdit, onResetPassword, onSetStatus }) => {
  const rows = Array.isArray(items) ? items : [];
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All System Users</h2>
      </div>

      <div className="border-t" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No system users found</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[980px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((item) => (
                <TableRow key={item?.id || item?.email}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="font-semibold text-foreground">{item?.name || "—"}</div>
                  </TableCell>

                  <TableCell className="py-4 align-top text-muted-foreground">{item?.email || "—"}</TableCell>

                  <TableCell className="py-4 align-top">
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

                  <TableCell className="py-4 align-top">
                    <UserStatusPill status={item?.status} />
                  </TableCell>

                  <TableCell className="py-4 align-top text-muted-foreground">{formatDateTime(item?.lastLoginAt)}</TableCell>

                  <TableCell className="py-4 pr-5 align-top text-right">
                    <UserRowActions
                      item={item}
                      onEdit={onEdit}
                      onResetPassword={onResetPassword}
                      onSetStatus={onSetStatus}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination ? (
        <AdminTablePagination page={page} totalPages={totalPages} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </Card>
  );
};

export default UsersTable;
