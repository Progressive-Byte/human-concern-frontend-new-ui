"use client";

import { useEffect, useMemo, useState } from "react";
import { downloadAdminTransactionExport, getAdminTransactionExportFields } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

// Remember the last selection so the admin does not re-tick the same fields every time.
const STORAGE_KEY = "hc_txn_export_fields";

// Matches DEFAULT_FIELDS on the API, so a first-time download is a sensible summary.
const DEFAULT_KEYS = [
  "reference",
  "createdAt",
  "status",
  "amount",
  "currency",
  "donorName",
  "campaignName",
  "formName",
];

function readSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
}

function saveSelection(keys) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    /* A blocked localStorage is not worth failing the download over. */
  }
}

const DownloadExcelDialog = ({ open, onClose, transactionId }) => {
  const toast = useToast();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState([]);
  const [downloading, setDownloading] = useState(false);

  // Default to the last selection; on a first visit fall back to the API's own defaults.
  useEffect(() => {
    if (!open) return undefined;

    let alive = true;
    setLoading(true);
    setError("");
    getAdminTransactionExportFields()
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.data?.groups) ? res.data.groups : [];
        setGroups(list);
        const allowed = list.flatMap((g) => g.fields.map((f) => f.key));
        const saved = readSaved().filter((k) => allowed.includes(k));
        setSelected(saved.length ? saved : allowed.filter((k) => DEFAULT_KEYS.includes(k)));
      })
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Could not load the export fields.");
        setGroups([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [open]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const totalFields = groups.reduce((sum, g) => sum + g.fields.length, 0);

  function toggle(key) {
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  function toggleGroup(group) {
    const keys = group.fields.map((f) => f.key);
    const allOn = keys.every((k) => selectedSet.has(k));
    setSelected((prev) => (allOn ? prev.filter((k) => !keys.includes(k)) : Array.from(new Set([...prev, ...keys]))));
  }

  async function download() {
    if (!selected.length) return;
    setDownloading(true);
    setError("");
    try {
      saveSelection(selected);
      await downloadAdminTransactionExport(transactionId, { fields: selected, format: "xlsx" });
      toast.success("Export downloaded");
      onClose?.();
    } catch (e) {
      const message = e?.message || "Could not download the export.";
      setError(message);
      toast.error(message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[88vh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden sm:max-w-2xl">
        <DialogHeader className="-mx-4 gap-1 border-b px-4 pb-4 pr-10">
          <DialogTitle>Download Excel</DialogTitle>
          <DialogDescription>Choose what this file should contain. One worksheet per section.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto py-4">
          {error ? (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 rounded-xl" />
              <Skeleton className="h-24 rounded-xl" />
            </div>
          ) : groups.length === 0 ? (
            <Empty className="border-0 py-6">
              <EmptyDescription>No exportable fields.</EmptyDescription>
            </Empty>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => {
                const keys = group.fields.map((f) => f.key);
                const count = keys.filter((k) => selectedSet.has(k)).length;
                const allOn = count === keys.length;

                return (
                  <Card key={group.group} size="sm" className="gap-0 py-0">
                    <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
                      <div className="text-sm font-semibold text-foreground">{group.group}</div>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => toggleGroup(group)}
                        className="h-auto p-0"
                      >
                        {allOn ? "Clear all" : "Select all"}
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 px-4 py-3 sm:grid-cols-2">
                      {group.fields.map((field) => {
                        const fieldId = `export-field-${field.key}`;
                        return (
                          <div
                            key={field.key}
                            className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/50"
                          >
                            <Checkbox
                              id={fieldId}
                              checked={selectedSet.has(field.key)}
                              onCheckedChange={() => toggle(field.key)}
                            />
                            <Label htmlFor={fieldId} className="min-w-0 flex-1 cursor-pointer truncate font-normal">
                              {field.label}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between">
          <span className="text-sm text-muted-foreground">
            {selected.length} of {totalFields} fields selected
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={download} disabled={downloading || selected.length === 0}>
              {downloading ? "Preparing…" : "Download"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DownloadExcelDialog;
