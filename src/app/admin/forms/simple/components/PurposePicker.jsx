"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminCauses } from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

const PurposePicker = ({ selectedIds = [], onChange, onDirty, disabled = false }) => {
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
        setCauses(normalizeItems(res).filter(isSelectableCause));
      } catch (e) {
        if (!alive) return;
        setCauses([]);
        setError(e?.message || "Failed to load purposes.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold leading-tight text-foreground">Donation Purposes</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">These come from your Causes list.</p>
        </div>
        <div className="text-[13px] text-muted-foreground sm:text-right">
          <span className="font-semibold text-foreground">{selectedSet.size}</span> selected
        </div>
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-32 rounded-full" />
          ))}
        </div>
      ) : causes.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-muted-foreground">No causes available.</div>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          {causes.map((cause) => {
            const id = String(cause?._id || cause?.id || "").trim();
            const active = id ? selectedSet.has(id) : false;
            const emoji = String(cause?.iconEmoji || "").trim();

            return (
              <Button
                key={id || cause?.name}
                type="button"
                size="sm"
                variant={active ? "secondary" : "outline"}
                onClick={() => toggle(id)}
                disabled={!id || disabled}
                aria-pressed={active}
                className="rounded-full"
              >
                {emoji ? <span className="mr-1.5">{emoji}</span> : null}
                {String(cause?.name || "Cause")}
              </Button>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default PurposePicker;
