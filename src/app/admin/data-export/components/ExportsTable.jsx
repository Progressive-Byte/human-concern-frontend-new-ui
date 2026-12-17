"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";

import StatusBadge from "@/app/admin/components/StatusBadge";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatWhen(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

function formatDay(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "—";
  }
}

function statusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "queued") return "warning";
  if (s === "processing") return "info";
  if (s === "completed") return "success";
  if (s === "failed") return "danger";
  return "muted";
}

const TABLE_COLUMNS = [
  { key: "created", label: "Created", index: 1, fixed: true },
  { key: "admin", label: "Admin", index: 2 },
  { key: "tables", label: "Tables", index: 3 },
  { key: "range", label: "Range", index: 4 },
  { key: "format", label: "Format", index: 5 },
  { key: "status", label: "Status", index: 6 },
  { key: "size", label: "Size", index: 7 },
  { key: "actions", label: "Actions", index: 8, fixed: true }
];

const ExportsTable = ({
  jobs = [],
  loading = false,
  hasPending = false,
  downloadingId = "",
  deletingId = "",
  onDownload,
  onDeleteRequest,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">Exports</h2>
        {hasPending ? <span className="text-xs text-muted-foreground">Waiting for the export worker…</span> : null}
      </div>

      <TableColumnPicker tableKey="exports" columns={TABLE_COLUMNS} />
      <Table className={`${tableColumnClass("exports")} min-w-[1000px]`}>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={tableHeadClass}>Created</TableHead>
            <TableHead className={tableHeadClass}>Admin</TableHead>
            <TableHead className={tableHeadClass}>Tables</TableHead>
            <TableHead className={tableHeadClass}>Range</TableHead>
            <TableHead className={tableHeadClass}>Format</TableHead>
            <TableHead className={tableHeadClass}>Status</TableHead>
            <TableHead className={tableHeadClass}>Size</TableHead>
            <AdminTableActionHead width="w-[190px] min-w-[190px] max-w-[190px]" />
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <AdminTableSkeletonRows colSpan={8} height="h-14" />
          ) : jobs.length === 0 ? (
            <AdminTableEmptyRow colSpan={8} title="No exports yet" description="Create an export to see it here." />
          ) : (
            jobs.map((job) => {
              const busy = job.status === "queued" || job.status === "processing";

              return (
                <TableRow key={job.id} className="group hover:bg-muted/50">
                  <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatWhen(job.createdAt)}</TableCell>
                  <TableCell className="h-14 px-4 py-0">
                    <div className="max-w-[220px] truncate" title={job.adminEmail || ""}>{job.adminEmail || "—"}</div>
                  </TableCell>
                  <TableCell className="h-14 px-4 py-0 whitespace-normal">
                    <div className="flex flex-wrap gap-1.5">
                      {(job.tables || []).map((t) => (
                        <Badge key={t.key} variant="secondary" className="font-semibold">
                          {`${t.label} · ${t.rowCount || 0}${t.truncated ? " (capped)" : ""}${
                            t.selected ? ` · ${t.selected} selected` : ""
                          }`}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="h-14 px-4 py-0 text-xs text-muted-foreground">
                    {job.filters ? `${formatDay(job.filters.from)} → ${formatDay(job.filters.to)}` : "All time"}
                  </TableCell>
                  <TableCell className="h-14 px-4 py-0 uppercase">{job.format}</TableCell>
                  <TableCell className="h-14 px-4 py-0">
                    <StatusBadge tone={statusTone(job.status)}>{job.status}</StatusBadge>
                    {job.error ? <div className="mt-1 text-xs text-destructive">{job.error}</div> : null}
                  </TableCell>
                  <TableCell className="h-14 px-4 py-0 text-muted-foreground">{formatBytes(job.fileSize)}</TableCell>
                  <AdminTableActionCell height="h-14" width="w-[190px] min-w-[190px] max-w-[190px]">
                    <div className="flex items-center justify-end gap-2">
                      {job.downloadable ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onDownload?.(job)}
                          disabled={downloadingId === job.id}
                        >
                          {downloadingId === job.id ? "Downloading…" : "Download"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">{job.expired ? "Expired" : "—"}</span>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => onDeleteRequest?.(job)}
                        disabled={deletingId === job.id || busy}
                        title={
                          busy
                            ? "This export is still running — you can delete it once it finishes"
                            : "Delete this export"
                        }
                      >
                        {deletingId === job.id ? "Deleting…" : "Delete"}
                      </Button>
                    </div>
                  </AdminTableActionCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default ExportsTable;
