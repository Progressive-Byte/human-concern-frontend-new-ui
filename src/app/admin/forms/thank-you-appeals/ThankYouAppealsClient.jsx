"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getAdminForms, getAdminThankYouAppeals, updateAdminThankYouAppeals } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import Link from "next/link";

const MAX_PICKED = 12;

// Same shape the Forms table reads, so a picked form shows the name an admin recognizes.
function displayName(item) {
  return item?.name || item?.basics?.public?.displayName || item?.public?.displayName || "Untitled form";
}

function statusOf(item) {
  return String(item?.status || "draft");
}

function idOf(item) {
  return String(item?.id || item?._id || "");
}

const ThankYouAppealsClient = () => {
  const toast = useToast();

  const [enabled, setEnabled] = useState(true);
  // [{ id, name, status }] in display order.
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [pickerOpen, setPickerOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [query, setQuery] = useState("");

  /*
    Every change is saved straight away, so there is no Save button to forget. Clicks can arrive
    faster than the network: one write runs at a time, and anything clicked meanwhile is coalesced
    into a single follow-up write with the newest state.
  */
  const pendingRef = useRef(null);
  const writingRef = useRef(false);

  function applyFromResponse(res) {
    const data = res?.data ?? res ?? {};
    setEnabled(data.enabled !== false);
    setPicked(Array.isArray(data.forms) ? data.forms : []);
  }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getAdminThankYouAppeals()
      .then((res) => {
        if (alive) applyFromResponse(res);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Could not load the thank-you appeals list.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // The picker needs published forms only. Simple forms are excluded client-side rather than in
  // the query: forms saved before `formKind` existed have no field and behave as complex, and a
  // `formKind: "complex"` filter would hide them.
  // `options` returns a flat id/name/status list without pagination, which is all this needs.
  useEffect(() => {
    if (!pickerOpen) return undefined;
    let alive = true;
    setOptionsLoading(true);
    getAdminForms({ status: "published", q: query, options: "true" })
      .then((res) => {
        if (!alive) return;
        const data = res?.data ?? res ?? {};
        const items = Array.isArray(data.items) ? data.items : [];
        setOptions(items.filter((item) => item?.formKind !== "simple"));
      })
      .catch(() => {
        if (alive) setOptions([]);
      })
      .finally(() => {
        if (alive) setOptionsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [pickerOpen, query]);

  async function flush() {
    // One write at a time. A click during a request only updates `pendingRef`, and the loop
    // below picks it up, so the final state always reaches the server.
    if (writingRef.current) return;
    writingRef.current = true;
    setSaving(true);
    setError("");

    try {
      while (pendingRef.current) {
        const payload = pendingRef.current;
        pendingRef.current = null;
        /*
          The response is not written back into the list: the admin may already have clicked
          again, and the page is showing the newest choice. A failure below reloads the truth.
        */
        await updateAdminThankYouAppeals({
          enabled: payload.enabled,
          formIds: payload.picked.map((f) => f.id),
        });
      }
    } catch (e) {
      const message = e?.message || "Could not save the change.";
      setError(message);
      toast.error(message);
      // After a failed write the server is the only truth, so show what it really holds.
      try {
        applyFromResponse(await getAdminThankYouAppeals());
      } catch {
        /* The error above already explains it. */
      }
    } finally {
      writingRef.current = false;
      setSaving(false);
    }
  }

  // Show the change at once, then persist it. The list is what the admin chose, so it is not
  // replaced by the response mid-edit.
  function commit(nextEnabled, nextPicked) {
    setEnabled(nextEnabled);
    setPicked(nextPicked);
    pendingRef.current = { enabled: nextEnabled, picked: nextPicked };
    flush();
  }

  const pickedIds = useMemo(() => new Set(picked.map((f) => f.id)), [picked]);
  const atLimit = picked.length >= MAX_PICKED;

  function addForm(item) {
    const id = idOf(item);
    if (!id || pickedIds.has(id)) return;
    commit(enabled, [...picked, { id, name: displayName(item), status: statusOf(item) }]);
    toast.success("Added");
  }

  function removeForm(id) {
    commit(enabled, picked.filter((f) => f.id !== id));
  }

  function move(id, direction) {
    const index = picked.findIndex((f) => f.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= picked.length) return;
    const next = [...picked];
    [next[index], next[target]] = [next[target], next[index]];
    commit(enabled, next);
  }

  const statusLabel = saving ? "Saving…" : "All changes saved";

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-tight text-[#111827]">Thank-you appeals</h1>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Choose the forms shown under “Support other urgent appeals!” on the donation thank-you page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 text-[12px] ${saving ? "text-[#6B7280]" : "text-[#16A34A]"}`}
            aria-live="polite"
          >
            {saving ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#D1D5DB] border-t-[#6B7280]" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                <path
                  d="M5 12l5 5 9-10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {statusLabel}
          </span>
          <Link
            href="/admin/forms"
            className="inline-flex items-center rounded-xl border border-solid border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            Back to forms
          </Link>
        </div>
      </div>

      {error ? (
        <div className="hc-animate-fade-up rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      ) : null}

      <section className="hc-animate-fade-up rounded-2xl border border-solid border-[#E5E7EB] bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-[13px] font-semibold text-[#111827]">Show the section</div>
            <div className="mt-1 text-[12px] text-[#6B7280]">
              Off hides the whole section on the thank-you page. The picked list is kept.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Show the thank-you appeals section"
            onClick={() => commit(!enabled, picked)}
            disabled={loading}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${enabled ? "bg-red-600" : "bg-[#D1D5DB]"} disabled:opacity-60`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`}
            />
          </button>
        </div>
      </section>

      <section className="hc-animate-fade-up rounded-2xl border border-solid border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-[#111827]">Forms in this section</div>
            <div className="mt-1 text-[12px] text-[#6B7280]">
              Shown top to bottom. Up to {MAX_PICKED}. Nothing picked means the section is hidden.
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setQuery(""); setPickerOpen(true); }}
            disabled={loading || atLimit}
            className="inline-flex items-center rounded-xl bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            Add form
          </button>
        </div>

        {loading ? (
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#F3F4F6]" />
        ) : picked.length === 0 ? (
          <p className="mt-4 text-[13px] text-[#6B7280]">No forms picked yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#F3F4F6]">
            {picked.map((f, index) => (
              <li key={f.id} className="flex items-center gap-3 py-3">
                <span className="w-6 text-[12px] font-semibold text-[#6B7280]">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-[#111827]">{f.name || "Untitled form"}</p>
                  <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">{f.status || "draft"}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(f.id, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                    className="rounded-lg border border-solid border-[#E5E7EB] px-2 py-1 text-[12px] text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(f.id, 1)}
                    disabled={index === picked.length - 1}
                    aria-label="Move down"
                    className="rounded-lg border border-solid border-[#E5E7EB] px-2 py-1 text-[12px] text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => removeForm(f.id)}
                    className="rounded-lg border border-solid border-[#E5E7EB] px-2 py-1 text-[12px] text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pickerOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/40"
            onClick={() => setPickerOpen(false)}
          />
          <div className="relative w-full max-w-[640px] rounded-2xl bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[#111827]">Add a form</h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg px-2 py-1 text-[12px] text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                Done
              </button>
            </div>

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search published forms…"
              className="mt-3 w-full rounded-xl border border-solid border-[#E5E7EB] px-3 py-2.5 text-[13px] text-[#111827] outline-none focus:border-[#EA3335]"
            />

            <div className="mt-3 max-h-[380px] overflow-y-auto">
              {optionsLoading ? (
                <div className="h-20 animate-pulse rounded-xl bg-[#F3F4F6]" />
              ) : options.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[#6B7280]">No published forms found.</p>
              ) : (
                <ul className="divide-y divide-[#F3F4F6]">
                  {options.map((item) => {
                    const id = idOf(item);
                    const already = pickedIds.has(id);
                    return (
                      <li key={id} className="flex items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-[#111827]">{displayName(item)}</p>
                          <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">{statusOf(item)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addForm(item)}
                          disabled={already || atLimit}
                          className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold ${
                            already
                              ? "border border-solid border-[#E5E7EB] bg-white text-[#6B7280]"
                              : "bg-red-600 text-white hover:bg-red-700"
                          } disabled:cursor-default`}
                        >
                          {already ? "Added ✓" : "Add"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
};

export default ThankYouAppealsClient;
