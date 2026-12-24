"use client";

import { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";
import {
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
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


const LogsTable = ({ rows = [], loading = false, pagination = null, onPrev, onNext, onPageChange, onPageSizeChange }) => {
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);
  const limit = Number(pagination?.limit || 20);

  return (
    <div className="space-y-4">
      <Table className={`${tableColumnClass("logs")} min-w-[980px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Time</TableHead>
            <TableHead className={tableHeadClass}>Action</TableHead>
            <TableHead className={tableHeadClass}>Actor</TableHead>
            <TableHead className={tableHeadClass}>Target</TableHead>
            <TableHead className={tableHeadClass}>IP</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={5} />
          ) : rows.length === 0 ? (
            <AdminTableEmptyRow colSpan={5} title="No logs found" description="No logs match these filters." />
          ) : (
            rows.map((it, idx) => {
              const createdAt = it?.createdAt || it?.at || it?.timestamp;
              const action = String(it?.action || "").trim() || "—";
              const actorEmail = String(it?.actorEmail || it?.actor?.email || "").trim() || "—";
              const targetType = String(it?.targetType || it?.target?.type || "").trim();
              const targetId = String(it?.targetId || it?.target?.id || "").trim();
              const target = targetType || targetId ? `${targetType || "—"}${targetId ? `:${targetId}` : ""}` : "—";
              const ip = String(it?.ip || "").trim() || "—";

              return (
                <TableRow key={it?._id || it?.id || it?.requestId || idx} className="hover:bg-muted/50">
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">{formatDateTime(createdAt)}</TableCell>
                  <TableCell className="h-11 px-4 py-0">
                    <Badge variant="secondary">{action}</Badge>
                  </TableCell>
                  <TableCell className="h-11 max-w-[240px] px-4 py-0">
                    <div className="truncate" title={actorEmail}>{actorEmail}</div>
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">
                    <div className="max-w-[320px] truncate" title={target}>{target}</div>
                  </TableCell>
                  <TableCell className="h-11 px-4 py-0 text-muted-foreground">{ip}</TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <AdminTablePagination
          page={page}
          totalPages={totalPages}
          onPrev={onPrev}
          onNext={onNext}
          onPageChange={onPageChange}
          disabled={loading}
          summary={<PaginationSummary page={page} limit={limit} total={total} label="logs" />}
          pageSize={limit}
          onPageSizeChange={onPageSizeChange}
        />
      ) : null}
    </div>
  );
};

export default LogsTable;
