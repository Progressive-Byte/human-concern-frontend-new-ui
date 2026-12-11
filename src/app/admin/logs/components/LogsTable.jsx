"use client";

import AdminTablePagination from "@/app/admin/components/AdminTablePagination";
import { Badge } from "@/components/ui/badge";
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

function formatDateTime(value) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-US", { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

const LogsTable = ({ rows = [], loading = false, pagination = null, onPrev, onNext }) => {
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);
  const limit = Number(pagination?.limit || 20);
  const shown = Math.min(total || 0, page * limit);

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 overflow-hidden p-0">
      <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-foreground">Audit Logs</h2>
        <p className="mt-1 text-sm text-muted-foreground">Track admin actions, targets, and request metadata.</p>
      </div>
      <div className="border-t" />

      {loading ? (
        <div className="space-y-3 px-5 py-4">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No logs found</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[980px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Time</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="pr-5">IP</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((it, idx) => {
                const createdAt = it?.createdAt || it?.at || it?.timestamp;
                const action = String(it?.action || "").trim() || "—";
                const actorEmail = String(it?.actorEmail || it?.actor?.email || "").trim() || "—";
                const targetType = String(it?.targetType || it?.target?.type || "").trim();
                const targetId = String(it?.targetId || it?.target?.id || "").trim();
                const target = targetType || targetId ? `${targetType || "—"}${targetId ? `:${targetId}` : ""}` : "—";
                const ip = String(it?.ip || "").trim() || "—";

                return (
                  <TableRow key={it?._id || it?.id || it?.requestId || idx}>
                    <TableCell className="px-5 py-4 align-top text-muted-foreground">{formatDateTime(createdAt)}</TableCell>
                    <TableCell className="py-4 align-top">
                      <Badge variant="secondary">{action}</Badge>
                    </TableCell>
                    <TableCell className="py-4 align-top">{actorEmail}</TableCell>
                    <TableCell className="py-4 align-top text-muted-foreground">
                      <div className="max-w-[280px] truncate" title={target}>{target}</div>
                    </TableCell>
                    <TableCell className="py-4 pr-5 align-top text-muted-foreground">{ip}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination ? (
        <AdminTablePagination
          page={page}
          totalPages={totalPages}
          onPrev={onPrev}
          onNext={onNext}
          summary={
            <>
              Showing <span className="font-medium text-foreground">{shown}</span> of{" "}
              <span className="font-medium text-foreground">{total}</span> logs
            </>
          }
        />
      ) : null}
    </Card>
  );
};

export default LogsTable;
