"use client";

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">All Roles</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Role permissions decide which areas and actions each user can access.
        </p>
      </div>

      <div className="border-t" />

      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No roles found</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[760px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Role</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((role) => (
                <TableRow key={role?.id || role?.key}>
                  <TableCell className="px-5 py-4 align-top">
                    <div className="font-semibold text-foreground">{role?.name || "—"}</div>
                  </TableCell>
                  <TableCell className="py-4 align-top font-mono text-xs text-muted-foreground">{role?.key || "—"}</TableCell>
                  <TableCell className="py-4 align-top text-muted-foreground">
                    {Array.isArray(role?.permissionKeys) ? role.permissionKeys.length : 0}
                  </TableCell>
                  <TableCell className="py-4 align-top">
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
                  <TableCell className="py-4 pr-5 align-top text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label="Row actions"
                        className={buttonVariants({ variant: "ghost", size: "icon" })}
                      >
                        <MoreHorizontal />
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
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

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
    </Card>
  );
};

export default RolesTable;
