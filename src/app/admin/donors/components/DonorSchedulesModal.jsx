"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getAdminDonorSchedules } from "@/services/admin";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/utils/helpers";

const STATUS_OPTIONS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

function unwrapArray(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

function unwrapSummary(res) {
  return res?.summary || res?.data?.summary || res?.data?.data?.summary || null;
}

function scheduleTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "active") return "success";
  if (s === "paused") return "warning";
  if (s === "cancelled" || s === "canceled") return "danger";
  if (s === "completed") return "info";
  return "muted";
}

function SummaryTile({ label, value }) {
  return (
    <Card size="sm" className="gap-0 py-0">
      <CardContent className="px-4 py-3">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 text-lg font-semibold text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}

const DonorSchedulesModal = ({ open, donorKey, onClose }) => {
  const router = useRouter();
  const key = useMemo(() => String(donorKey || "").trim(), [donorKey]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("all");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);
    setRows([]);
    setSummary(null);
    setStatus("all");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!key) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorSchedules(key, { status });
        if (!alive) return;
        setRows(unwrapArray(res));
        setSummary(unwrapSummary(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load schedules.");
        setRows([]);
        setSummary(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [open, key, status]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>All Schedules</DialogTitle>
          <DialogDescription>{key || "—"}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {summary ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <SummaryTile label="Total" value={Number(summary?.totalSchedules || 0)} />
            <SummaryTile label="Active" value={Number(summary?.activeSchedules || 0)} />
            <SummaryTile label="Paused" value={Number(summary?.pausedSchedules || 0)} />
            <SummaryTile label="Completed" value={Number(summary?.completedSchedules || 0)} />
            <SummaryTile label="Cancelled" value={Number(summary?.cancelledSchedules || 0)} />
          </div>
        ) : null}

        <Tabs value={status} onValueChange={setStatus} className="w-full overflow-x-auto">
          <TabsList className="w-max">
            {STATUS_OPTIONS.map((option) => (
              <TabsTrigger key={option.key} value={option.key}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No schedules.</EmptyDescription>
          </Empty>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table className="min-w-[820px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Fund</TableHead>
                  <TableHead className={tableHeadClass}>Campaign / Form</TableHead>
                  <TableHead className={tableHeadClass}>Base amount</TableHead>
                  <TableHead className={tableHeadClass}>Frequency</TableHead>
                  <TableHead className={tableHeadClass}>Status</TableHead>
                  <TableHead className={tableHeadClass}>Payment</TableHead>
                  <TableHead className={`${tableHeadClass} text-right`}>Next charge</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s, idx) => {
                  const id = String(s?.scheduleId || s?.donationId || "");
                  const openDetails = () => {
                    if (!id) return;
                    router.push(`/admin/schedules/${encodeURIComponent(id)}`);
                  };
                  const fund =
                    [s?.fundLabel, s?.fundCode ? `Fund ${s.fundCode}` : "", s?.designationCode ? `Designation ${s.designationCode}` : ""]
                      .filter(Boolean)
                      .join(" · ") || "—";
                  const campaignForm = [s?.campaignName, s?.formName].filter(Boolean).join(" · ") || "—";
                  const payment = [s?.paymentMethod, s?.paymentMask].filter(Boolean).join(" ").trim() || "Card on file";
                  const scheduleStatus = String(s?.scheduleStatus || s?.status || "—");
                  return (
                    <TableRow
                      key={id || idx}
                      onClick={openDetails}
                      className={id ? "cursor-pointer hover:bg-muted/50" : "hover:bg-muted/50"}
                    >
                      <TableCell className="px-4 py-3">{fund}</TableCell>
                      <TableCell className="py-3 text-muted-foreground">{campaignForm}</TableCell>
                      <TableCell className="py-3 font-semibold">
                        {formatCurrency(Number(s?.baseAmount || 0), String(s?.currency || "USD"))}
                      </TableCell>
                      <TableCell className="py-3 text-muted-foreground">{s?.frequencyLabel || "—"}</TableCell>
                      <TableCell className="py-3">
                        <StatusBadge tone={scheduleTone(scheduleStatus)}>{scheduleStatus}</StatusBadge>
                      </TableCell>
                      <TableCell className="py-3 text-muted-foreground">{payment}</TableCell>
                      <TableCell className="pr-4 py-3 text-right text-muted-foreground">
                        <div>{s?.nextDueDate ? formatDate(s.nextDueDate) : "—"}</div>
                        {id ? <div className="mt-1 text-xs font-semibold text-foreground">View details →</div> : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default DonorSchedulesModal;
