"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { downloadAdminTransactionExport, getAdminTransactionExportFields } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";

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

  // Close on Escape, like the other admin dialogs.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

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

  if (!open || typeof document === "undefined") return null;

  const dialog = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Download Excel"
        onClick={(e) => e.stopPropagation()}
        className="hc-animate-fade-up flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">Download Excel</h2>
            <p className="mt-0.5 text-[12px] text-[#6B7280]">
              Choose what this file should contain. One worksheet per section.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {error ? (
            <div className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-600">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-[#F3F4F6]" />
          ) : groups.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[#6B7280]">No exportable fields.</p>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => {
                const keys = group.fields.map((f) => f.key);
                const count = keys.filter((k) => selectedSet.has(k)).length;
                const allOn = count === keys.length;

                return (
                  <div key={group.group} className="rounded-xl border border-solid border-[#E5E7EB]">
                    <div className="flex items-center justify-between gap-3 border-b border-[#F3F4F6] px-4 py-2.5">
                      <div className="text-[13px] font-semibold text-[#111827]">{group.group}</div>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group)}
                        className="cursor-pointer text-[12px] font-medium text-[#EA3335] hover:underline"
                      >
                        {allOn ? "Clear all" : "Select all"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 px-4 py-3 sm:grid-cols-2">
                      {group.fields.map((field) => (
                        <label
                          key={field.key}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-[13px] text-[#111827] hover:bg-[#F9FAFB]"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSet.has(field.key)}
                            onChange={() => toggle(field.key)}
                            className="h-4 w-4 cursor-pointer accent-[#EA3335]"
                          />
                          <span className="truncate">{field.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] px-6 py-4">
          <span className="text-[12px] text-[#6B7280]">
            {selected.length} of {totalFields} fields selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-solid border-[#E5E7EB] px-4 py-2.5 text-[13px] font-semibold text-[#111827] hover:bg-[#F9FAFB]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={download}
              disabled={downloading || selected.length === 0}
              className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloading ? "Preparing…" : "Download"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
};

export default DownloadExcelDialog;
