"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  getAdminExportEntities,
  createAdminExportJob,
  getAdminExportJobs,
  downloadAdminExport,
  deleteAdminExport,
  getAdminCampaigns,
  getAdminForms,
} from "@/services/admin";
import DataExportHeader from "./components/DataExportHeader";
import TablesColumnsCard from "./components/TablesColumnsCard";
import ExportOptionsCard from "./components/ExportOptionsCard";
import ExportsTable from "./components/ExportsTable";

function useHasPermission(perm) {
  try {
    const ctx = useAdminAuth();
    const admin = ctx?.admin;
    if (!admin) return true;
    const role = String(admin?.role || "").toLowerCase();
    if (role === "super_admin" || role === "super-admin" || role === "admin" || role === "owner") return true;
    const perms = Array.isArray(admin?.permissions) ? admin.permissions : [];
    if (perms.length === 0) return true;
    const required = String(perm || "").toLowerCase();
    const prefix = required.split(".")[0];
    return perms.some((x) => {
      const p = String(x || "").toLowerCase();
      return p === required || p === `${prefix}.*` || p === "*";
    });
  } catch {
    return true;
  }
}

function normalizeObj(res) {
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  if (res?.data?.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)) return res.data.data;
  return res && typeof res === "object" ? res : {};
}

function normalizeItems(res) {
  const r = res || {};
  if (Array.isArray(r?.data?.items)) return r.data.items;
  if (Array.isArray(r?.data?.data?.items)) return r.data.data.items;
  if (Array.isArray(r?.items)) return r.items;
  if (Array.isArray(r?.data)) return r.data;
  return [];
}

const DataExportPageClient = () => {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const canExport = useHasPermission("data.export");
  /* A page can link here with the tables it already shows, e.g. ?tables=donations,transactions. */
  const requestedTablesParam = useSearchParams().get("tables") || "";

  const [entities, setEntities] = useState([]);
  const [selection, setSelection] = useState({});
  const [format, setFormat] = useState("csv");
  /* Optional created-date range; empty means "all time". */
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [downloadingId, setDownloadingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [deleteJob, setDeleteJob] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [error, setError] = useState("");
  /* Tables that let the admin pick rows (Campaigns, Campaign Forms). */
  const [rowOptions, setRowOptions] = useState({});
  const [rowSelection, setRowSelection] = useState({});

  const loadJobs = useCallback(async () => {
    try {
      const res = await getAdminExportJobs({ limit: 50 });
      const data = normalizeObj(res);
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (e) {
      setError(e?.message || "Failed to load exports.");
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [entRes] = await Promise.all([getAdminExportEntities(), loadJobs()]);
        if (!alive) return;
        const data = normalizeObj(entRes);
        const list = Array.isArray(data.entities) ? data.entities : [];
        setEntities(list);

        /* A linked page names its tables; select them with their default columns. */
        const requested = new Set(
          requestedTablesParam
            .split(",")
            .map((key) => key.trim())
            .filter(Boolean)
        );

        if (requested.size > 0) {
          const next = {};
          for (const entity of list) {
            if (!requested.has(entity.key)) continue;
            const columns =
              Array.isArray(entity.defaultColumns) && entity.defaultColumns.length > 0
                ? [...entity.defaultColumns]
                : entity.columns.slice(0, 5).map((col) => col.key);
            if (columns.length > 0) next[entity.key] = columns;
          }
          setSelection(next);
        } else {
          /* Opened from the sidebar with no page link: start with nothing selected. */
          setSelection({});
        }
      } catch (e) {
        if (alive) setError(e?.message || "Failed to load export tables.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadJobs, requestedTablesParam]);

  /* Load the campaign and form lists once, for the row pickers. */
  useEffect(() => {
    const keys = entities.filter((e) => e.selectableRows).map((e) => e.key);
    if (!keys.length) return undefined;

    let alive = true;
    (async () => {
      try {
        const [campaignRes, formRes] = await Promise.all([
          keys.includes("campaigns") ? getAdminCampaigns({ page: "1", limit: "500" }) : null,
          keys.includes("campaign_forms") ? getAdminForms({ page: "1", limit: "500" }) : null,
        ]);
        if (!alive) return;

        const next = {};
        if (campaignRes) {
          next.campaigns = normalizeItems(campaignRes)
            .map((c) => ({ value: String(c?.id || c?._id || ""), label: String(c?.name || "Untitled campaign") }))
            .filter((option) => option.value);
        }
        if (formRes) {
          next.campaign_forms = normalizeItems(formRes)
            .map((f) => ({ value: String(f?.id || f?._id || ""), label: String(f?.name || "Untitled form") }))
            .filter((option) => option.value);
        }
        setRowOptions(next);
      } catch {
        /* Leave the picker empty; the export still covers every row. */
      }
    })();

    return () => {
      alive = false;
    };
  }, [entities]);

  // Poll while something is still running.
  const hasPending = useMemo(() => jobs.some((j) => j.status === "queued" || j.status === "processing"), [jobs]);
  useEffect(() => {
    if (!hasPending) return undefined;
    const id = setInterval(() => {
      loadJobs().catch(() => {});
    }, 5000);
    return () => clearInterval(id);
  }, [hasPending, loadJobs]);

  const selectedTables = useMemo(
    () => Object.entries(selection).filter(([, cols]) => Array.isArray(cols) && cols.length),
    [selection],
  );

  /* Every table is picked, so the one switch above the list can show its state. */
  const allTablesSelected = useMemo(
    () =>
      entities.length > 0 &&
      entities.every((entity) => Array.isArray(selection[entity.key]) && selection[entity.key].length > 0),
    [entities, selection],
  );

  /* Every column of every table, which is what the one overall switch means. */
  function toggleAllTables() {
    setSelection((prev) => {
      const everySelected =
        entities.length > 0 &&
        entities.every((entity) => Array.isArray(prev[entity.key]) && prev[entity.key].length > 0);

      if (everySelected) return {};

      const next = {};
      for (const entity of entities) {
        next[entity.key] = entity.columns.map((c) => c.key);
      }
      return next;
    });
  }

  function toggleTable(entity) {
    const wasSelected = Array.isArray(selection[entity.key]) && selection[entity.key].length > 0;

    setSelection((prev) => {
      const next = { ...prev };
      if (Array.isArray(next[entity.key]) && next[entity.key].length) {
        delete next[entity.key];
      } else {
        next[entity.key] = entity.defaultColumns && entity.defaultColumns.length
          ? [...entity.defaultColumns]
          : entity.columns.slice(0, 5).map((c) => c.key);
        setExpanded((e) => ({ ...e, [entity.key]: true }));
      }
      return next;
    });

    /* Turning a table off also forgets the rows picked for it. */
    if (wasSelected) {
      setRowSelection((prev) => {
        if (!(entity.key in prev)) return prev;
        const next = { ...prev };
        delete next[entity.key];
        return next;
      });
    }
  }

  function toggleColumn(entity, columnKey) {
    setSelection((prev) => {
      const current = Array.isArray(prev[entity.key]) ? prev[entity.key] : [];
      const nextCols = current.includes(columnKey)
        ? current.filter((c) => c !== columnKey)
        : [...current, columnKey];
      const next = { ...prev };
      if (nextCols.length) next[entity.key] = nextCols;
      else delete next[entity.key];
      return next;
    });
  }

  function setAllColumns(entity, mode) {
    setSelection((prev) => ({
      ...prev,
      [entity.key]: mode === "all" ? entity.columns.map((c) => c.key) : [...(entity.defaultColumns || [])],
    }));
  }

  function clearColumns(entity) {
    setSelection((prev) => {
      const next = { ...prev };
      delete next[entity.key];
      return next;
    });
  }

  async function handleExport() {
    if (!selectedTables.length) {
      toast.error("Select at least one table and column");
      return;
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      toast.error("The end date must be on or after the start date");
      return;
    }
    setCreating(true);
    setError("");
    try {
      await createAdminExportJob({
        format,
        tables: selectedTables.map(([key, columns]) => {
          const ids = rowSelection[key] || [];
          return { key, columns, ...(ids.length ? { ids } : {}) };
        }),
        ...(dateFrom || dateTo
          ? { filters: { ...(dateFrom ? { from: dateFrom } : {}), ...(dateTo ? { to: dateTo } : {}) } }
          : {}),
      });
      toast.success("Export queued — it will appear below when ready");
      await loadJobs();
    } catch (e) {
      setError(e?.message || "Could not queue the export.");
      toast.error(e?.message || "Could not queue the export.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDownload(job) {
    setDownloadingId(job.id);
    try {
      await downloadAdminExport(job.id);
    } catch (e) {
      toast.error(e?.message || "Download failed");
    } finally {
      setDownloadingId("");
    }
  }

  async function confirmDelete() {
    if (!deleteJob) return;
    const job = deleteJob;
    setDeleteLoading(true);
    setDeletingId(job.id);
    try {
      await deleteAdminExport(job.id);
      toast.success("Export deleted");
      await loadJobs();
    } catch (e) {
      toast.error(e?.message || "Could not delete the export.");
    } finally {
      setDeletingId("");
      setDeleteLoading(false);
      setDeleteJob(null);
    }
  }

  if (!canExport) {
    return (
      <main className="min-w-0 space-y-6 p-4 md:p-6">
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertIcon size={16} />
          <AlertDescription className="text-amber-800">
            You do not have the `data.export` permission to access this area.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <DataExportHeader admin={admin} />

      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <TablesColumnsCard
          entities={entities}
          loading={loading}
          selection={selection}
          selectedTables={selectedTables}
          allTablesSelected={allTablesSelected}
          expanded={expanded}
          setExpanded={setExpanded}
          toggleAllTables={toggleAllTables}
          toggleTable={toggleTable}
          toggleColumn={toggleColumn}
          setAllColumns={setAllColumns}
          clearColumns={clearColumns}
          rowOptions={rowOptions}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
        />

        <ExportOptionsCard
          format={format}
          setFormat={setFormat}
          dateFrom={dateFrom}
          setDateFrom={setDateFrom}
          dateTo={dateTo}
          setDateTo={setDateTo}
          selectedTables={selectedTables}
          creating={creating}
          onExport={handleExport}
        />
      </div>

      <ExportsTable
        jobs={jobs}
        loading={loading}
        hasPending={hasPending}
        downloadingId={downloadingId}
        deletingId={deletingId}
        onDownload={handleDownload}
        onDeleteRequest={setDeleteJob}
      />

      <ConfirmDialog
        open={Boolean(deleteJob)}
        title="Delete this export?"
        description="Its file is removed from the server."
        confirmText="Delete"
        loading={deleteLoading}
        onClose={() => {
          if (!deleteLoading) setDeleteJob(null);
        }}
        onConfirm={confirmDelete}
      />
    </main>
  );
};

export default DataExportPageClient;
