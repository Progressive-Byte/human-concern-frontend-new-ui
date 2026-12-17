"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminCauses } from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function normalizeItems(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

function isSelectableCause(cause) {
  if (!cause) return false;
  if (cause.enabled === false) return false;
  const status = String(cause.status || "").trim().toLowerCase();
  if (status && status !== "active") return false;
  return true;
}

const PurposePicker = ({ selectedIds = [], onChange, onCausesLoaded, onDirty, disabled = false }) => {
  const [causes, setCauses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);

    (async () => {
      try {
        const res = await getAdminCauses({ page: "1", limit: "200", order: "asc", status: "active", enabled: "true" });
        if (!alive) return;
        const next = normalizeItems(res).filter(isSelectableCause);
        setCauses(next);
        onCausesLoaded?.(next);
      } catch (e) {
        if (!alive) return;
        setCauses([]);
        onCausesLoaded?.([]);
        setError(e?.message || "Failed to load purposes.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [onCausesLoaded]);

  const selectedSet = useMemo(
    () => new Set((Array.isArray(selectedIds) ? selectedIds : []).map((id) => String(id).trim()).filter(Boolean)),
    [selectedIds]
  );

  function toggle(id) {
    const key = String(id || "").trim();
    if (!key || disabled) return;

    const current = Array.from(selectedSet);
    const next = current.includes(key) ? current.filter((x) => x !== key) : [...current, key];
    onChange(next);
    onDirty?.();
  }

  return (
    <div className="space-y-3">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{selectedSet.size}</span> selected
      </div>

      {loading ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-32 rounded-full" />
          ))}
        </div>
      ) : causes.length === 0 ? (
        <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
          No causes available.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {causes.map((cause) => {
            const id = String(cause?._id || cause?.id || "").trim();
            const active = id ? selectedSet.has(id) : false;
            const emoji = String(cause?.iconEmoji || "").trim();

            return (
              <Button
                key={id || cause?.name}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => toggle(id)}
                disabled={!id || disabled}
                aria-pressed={active}
                className="min-h-11 sm:min-h-9"
              >
                {emoji ? <span className="mr-1.5">{emoji}</span> : null}
                {String(cause?.name || "Cause")}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PurposePicker;
