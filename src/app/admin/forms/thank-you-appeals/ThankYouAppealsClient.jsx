"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Loader2, Plus } from "lucide-react";
import { getAdminForms, getAdminThankYouAppeals, updateAdminThankYouAppeals } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import StatusPill from "@/app/admin/forms/components/StatusPill";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";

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

const ThankYouAppealsClient = ({ embedded = false }) => {
  const toast = useToast();

  const [enabled, setEnabled] = useState(true);
  // [{ id, name, status }] in display order.
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [debouncedQuery, setDebouncedQuery] = useState("");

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  function applyFromResponse(res) {
    const data = res?.data ?? res ?? {};
    setEnabled(data.enabled !== false);
    setPicked(Array.isArray(data.forms) ? data.forms : []);
  }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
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
  }, [reloadKey]);

  // The picker needs published forms only. Simple forms are excluded client-side rather than in
  // the query: forms saved before `formKind` existed have no field and behave as complex, and a
  // `formKind: "complex"` filter would hide them.
  // `options` returns a flat id/name/status list without pagination, which is all this needs.
  useEffect(() => {
    if (!pickerOpen) return undefined;
    let alive = true;
    setOptionsLoading(true);
    getAdminForms({ status: "published", q: debouncedQuery, options: "true" })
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
  }, [pickerOpen, debouncedQuery]);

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
  const Wrapper = embedded ? "div" : "main";

  return (
    <Wrapper className={embedded ? "space-y-6" : "min-w-0 space-y-6 p-4 md:p-6"}>
      <div
        className={
          embedded
            ? "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
            : "flex flex-col gap-4 md:flex-row md:items-start md:justify-between"
        }
      >
        <div className="min-w-0">
          {!embedded ? (
            <h1 className="text-2xl font-semibold leading-tight text-foreground">Thank-you appeals</h1>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Choose the forms shown under “Support other urgent appeals!” on the donation thank-you page.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 text-xs ${saving ? "text-muted-foreground" : "text-emerald-600"}`}
            aria-live="polite"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
            {statusLabel}
          </span>
          {!embedded ? (
            <Link href="/admin/forms" className={buttonVariants({ variant: "outline" })}>
              Back to forms
            </Link>
          ) : null}
        </div>
      </div>

      {embedded ? (
        <div className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Global setting.</span> Applies to all campaigns.
        </div>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card size="sm">
        <CardHeader>
          <CardTitle className="text-sm">Show the section</CardTitle>
          <CardDescription>
            Off hides the whole section on the thank-you page. The picked list is kept.
          </CardDescription>
          <CardAction>
            <Switch
              checked={enabled}
              onCheckedChange={(next) => commit(Boolean(next), picked)}
              disabled={loading}
              aria-label="Show the thank-you appeals section"
            />
          </CardAction>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Forms in this section</CardTitle>
            <CardDescription>
              Shown top to bottom. Up to {MAX_PICKED}. Nothing picked means the section is hidden.
            </CardDescription>
          </div>
          <div className="w-full shrink-0 sm:w-auto">
            <Button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                setPickerOpen(true);
              }}
              disabled={loading || atLimit}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus />
              Add form
            </Button>
          </div>
        </CardHeader>

        <CardContent>
        {loading ? (
          <Skeleton className="mt-4 h-20 rounded-xl" />
        ) : picked.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No forms picked yet.</p>
        ) : (
          <ul className="mt-4 divide-y">
            {picked.map((f, index) => (
              <li key={f.id} className="py-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 w-6 shrink-0 text-xs font-semibold text-muted-foreground">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium text-foreground">{f.name || "Untitled form"}</p>
                    <div className="mt-1">
                      <StatusPill status={f.status || "draft"} />
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    onClick={() => move(f.id, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    onClick={() => move(f.id, 1)}
                    disabled={index === picked.length - 1}
                    aria-label="Move down"
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeForm(f.id)}
                    className="h-8 text-destructive hover:text-destructive"
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        </CardContent>
      </Card>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-[640px]">
          <DialogHeader className="shrink-0">
            <DialogTitle>Add a form</DialogTitle>
            <DialogDescription>Pick from published forms.</DialogDescription>
          </DialogHeader>

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search published forms…"
            aria-label="Search published forms"
            className="shrink-0"
          />

          <div className="hc-mini-scroll max-h-[45dvh] min-h-0 flex-auto overflow-y-auto sm:max-h-[380px]">
            {optionsLoading ? (
              <Skeleton className="h-20 rounded-xl" />
            ) : options.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No published forms found.</p>
            ) : (
              <ul className="divide-y">
                {options.map((item) => {
                  const id = idOf(item);
                  const already = pickedIds.has(id);
                  return (
                    <li key={id} className="flex items-start gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 break-words text-sm font-medium text-foreground">{displayName(item)}</p>
                        <div className="mt-1">
                          <StatusPill status={statusOf(item)} />
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={already ? "outline" : "default"}
                        onClick={() => addForm(item)}
                        disabled={already || atLimit}
                        className="h-8 shrink-0 gap-1"
                      >
                        {already ? <Check /> : null}
                        {already ? "Added" : "Add"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <DialogFooter className="shrink-0">
            <Button type="button" variant="outline" onClick={() => setPickerOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Wrapper>
  );
};

export default ThankYouAppealsClient;
