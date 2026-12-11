"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminDonorCauses } from "@/services/admin";
import { tableHeadClass } from "@/app/admin/components/AdminTableParts";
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
import { formatCurrency } from "@/utils/helpers";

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

const DonorCausesModal = ({ open, donorKey, onClose }) => {
  const key = useMemo(() => String(donorKey || "").trim(), [donorKey]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);
    setRows([]);
    setSummary(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!key) return;
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminDonorCauses(key);
        if (!alive) return;
        setRows(unwrapArray(res));
        setSummary(unwrapSummary(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load causes.");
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
  }, [open, key]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[920px]">
        <DialogHeader>
          <DialogTitle>Donation by Cause</DialogTitle>
          <DialogDescription>{key || "—"}</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {summary ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SummaryTile label="Total Causes" value={Number(summary?.totalCauses || 0)} />
            <SummaryTile
              label="Total Donated"
              value={formatCurrency(Number(summary?.totalDonated || 0), summary?.currency || "USD")}
            />
            <SummaryTile label="Total Donations" value={Number(summary?.totalDonations || 0)} />
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        ) : rows.length === 0 ? (
          <Empty className="border-0 py-6">
            <EmptyDescription>No causes.</EmptyDescription>
          </Empty>
        ) : (
          <div className="w-full overflow-x-auto overflow-y-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>Cause</TableHead>
                  <TableHead className={tableHeadClass}>Total Donated</TableHead>
                  <TableHead className={tableHeadClass}>Donations</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c, idx) => {
                  const causeName = String(c?.causeName || "—");
                  const total = Number(c?.totalDonated || 0);
                  const count = Number(c?.donationCount || 0);
                  return (
                    <TableRow key={`${causeName}-${idx}`} className="hover:bg-muted/50">
                      <TableCell className="px-4 py-3">{causeName}</TableCell>
                      <TableCell className="py-3 font-semibold">{formatCurrency(total, c?.currency || "USD")}</TableCell>
                      <TableCell className="py-3 text-muted-foreground">{count}</TableCell>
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

export default DonorCausesModal;
