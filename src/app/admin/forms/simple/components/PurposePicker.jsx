"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminCauses } from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card>
      <CardHeader>
        <CardTitle>Donation Purposes <span className="text-destructive">*</span></CardTitle>
        <CardDescription>These come from your Causes list.</CardDescription>
        <CardAction>
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{selectedSet.size}</span> selected
          </div>
        </CardAction>
      </CardHeader>

      <CardContent>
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
        <div className="py-10 text-center text-sm text-muted-foreground">No causes available.</div>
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
      </CardContent>
    </Card>
  );
}

export default PurposePicker;
