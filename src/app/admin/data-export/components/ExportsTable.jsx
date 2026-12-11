"use client";

import StatusBadge from "@/app/admin/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    <Card className="hc-animate-fade-up gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">Exports</h2>
        {hasPending ? <span className="text-xs text-muted-foreground">Waiting for the export worker…</span> : null}
      </div>
      <div className="border-t" />

      {loading ? (
        <div className="space-y-2 p-5">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      ) : jobs.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No exports yet.</EmptyDescription>
        </Empty>
      ) : (
        <div className="hc-table-scroll">
          <Table containerClassName="overflow-visible" className="min-w-[900px]">
            <TableHeader>
              <TableRow className="text-left text-xs font-medium text-muted-foreground hover:bg-transparent">
                <TableHead className="px-5">Created</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Tables</TableHead>
                <TableHead>Range</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Size</TableHead>
                <TableHead className="pr-5 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {jobs.map((job) => {
                const busy = job.status === "queued" || job.status === "processing";

                return (
                  <TableRow key={job.id}>
                    <TableCell className="px-5 py-4 text-muted-foreground">{formatWhen(job.createdAt)}</TableCell>
                    <TableCell className="py-4">{job.adminEmail || "—"}</TableCell>
                    <TableCell className="whitespace-normal py-4">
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
                    <TableCell className="py-4 text-xs text-muted-foreground">
                      {job.filters ? `${formatDay(job.filters.from)} → ${formatDay(job.filters.to)}` : "All time"}
                    </TableCell>
                    <TableCell className="py-4 uppercase">{job.format}</TableCell>
                    <TableCell className="py-4">
                      <StatusBadge tone={statusTone(job.status)}>{job.status}</StatusBadge>
                      {job.error ? <div className="mt-1 text-xs text-destructive">{job.error}</div> : null}
                    </TableCell>
                    <TableCell className="py-4 text-muted-foreground">{formatBytes(job.fileSize)}</TableCell>
                    <TableCell className="py-4 pr-5 text-right">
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
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
};

export default ExportsTable;
