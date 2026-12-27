"use client";

import TableColumnPicker, { tableColumnClass } from "@/app/admin/components/TableColumnPicker";
import StatusBadge from "@/app/admin/components/StatusBadge";
import {
  AdminTableActionCell,
  AdminTableActionHead,
  AdminTableSkeletonRows,
  tableHeadClass,
} from "@/app/admin/components/AdminTableParts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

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

function ExportJobCard({ job, downloadingId, deletingId, onDownload, onDeleteRequest }) {
  const busy = job.status === "queued" || job.status === "processing";
  return (
    <div className="rounded-lg border p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground">{formatWhen(job.createdAt)}</div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{job.adminEmail || "—"}</div>
        </div>
        <StatusBadge tone={statusTone(job.status)}>{job.status}</StatusBadge>
      </div>

      {(job.tables || []).length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(job.tables || []).map((t) => (
            <Badge key={t.key} variant="secondary" className="font-semibold">
              {`${t.label} · ${t.rowCount || 0}${t.truncated ? " (capped)" : ""}${
                t.selected ? ` · ${t.selected} selected` : ""
              }`}
            </Badge>
          ))}
        </div>
      ) : null}

      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="min-w-0">
          <dt className="text-muted-foreground">Format</dt>
          <dd className="mt-0.5 font-semibold uppercase text-foreground">{job.format || "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">Size</dt>
          <dd className="mt-0.5 font-semibold text-foreground">{formatBytes(job.fileSize)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">Range</dt>
          <dd className="mt-0.5 text-foreground">
            {job.filters ? `${formatDay(job.filters.from)} → ${formatDay(job.filters.to)}` : "All time"}
          </dd>
        </div>
      </dl>

      {job.error ? <div className="mt-2 text-xs text-destructive">{job.error}</div> : null}

      <div className="mt-3 flex items-center justify-end gap-2 border-t pt-3">
        {job.downloadable ? (
          <Button
            variant="outline"
            onClick={() => onDownload?.(job)}
            disabled={downloadingId === job.id}
            className="h-11 flex-1"
          >
            {downloadingId === job.id ? "Downloading…" : "Download"}
          </Button>
        ) : (
          <span className="flex-1 text-xs text-muted-foreground">{job.expired ? "Expired" : "—"}</span>
        )}
        <Button
          variant="outline"
          onClick={() => onDeleteRequest?.(job)}
          disabled={deletingId === job.id || busy}
          title={
            busy
              ? "This export is still running — you can delete it once it finishes"
              : "Delete this export"
          }
          className="h-11 flex-1 text-destructive"
        >
          {deletingId === job.id ? "Deleting…" : "Delete"}
        </Button>
      </div>
    </div>
  );
}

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">Exports</h2>
        {hasPending ? <span className="text-xs text-muted-foreground">Waiting for the export worker…</span> : null}
        <div className="ml-auto hidden xl:block">
          <TableColumnPicker tableKey="exports" columns={getTableColumns("exports")} />
        </div>
      </div>

      {!loading && jobs.length === 0 ? (
        <div className="rounded-lg border px-4 py-12 text-center">
          <div className="text-sm font-semibold text-foreground">No exports yet</div>
          <div className="mt-1 text-xs text-muted-foreground">Create an export to see it here.</div>
        </div>
      ) : (
        <>
          <div className="space-y-3 xl:hidden">
            {loading ? (
              <>
                <Skeleton className="h-36 rounded-lg" />
                <Skeleton className="h-36 rounded-lg" />
              </>
            ) : (
              jobs.map((job) => (
                <ExportJobCard
                  key={job.id}
                  job={job}
                  downloadingId={downloadingId}
                  deletingId={deletingId}
                  onDownload={onDownload}
                  onDeleteRequest={onDeleteRequest}
                />
              ))
            )}
          </div>

          <div className="hidden xl:block">
            <Table className={`${tableColumnClass("exports")} min-w-[960px]`}>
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
        </>
      )}
    </div>
  );
};

export default ExportsTable;
