"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { getAdminFormObjectives, getAdminObjectives, updateAdminFormObjectives } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import WizardFooterNav from "./WizardFooterNav";
import StepErrorSummary from "./StepErrorSummary";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoHint } from "./builder/SettingsBlocks";
import { Skeleton } from "@/components/ui/skeleton";

function normalizeItemsResponse(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

function normalizeSelectedObjectiveIds(res) {
  const raw =
    res?.data?.objectiveIds ||
    res?.data?.data?.objectiveIds ||
    res?.objectiveIds ||
    res?.data?.items ||
    res?.data?.data?.items ||
    res?.items ||
    [];

  const list = Array.isArray(raw) ? raw : [];
  let ids = list
    .map((x) => (typeof x === "string" ? x : x?._id || x?.id))
    .map((x) => String(x || "").trim())
    .filter(Boolean);

  if (ids.length === 0) {
    const candidates = [res?.data?.data, res?.data, res].filter(Boolean);
    for (const c of candidates) {
      if (!c || typeof c !== "object") continue;
      for (const key of Object.keys(c)) {
        const v = c[key];
        const arr = Array.isArray(v) ? v : Array.isArray(v?.items) ? v.items : null;
        if (!arr || arr.length === 0) continue;
        ids = arr
          .map((x) => (typeof x === "string" ? x : x?._id || x?.id))
          .map((x) => String(x || "").trim())
          .filter(Boolean);
        if (ids.length) break;
      }
      if (ids.length) break;
    }
  }

  return Array.from(new Set(ids));
}

function isSelectableObjective(obj) {
  if (!obj) return false;
  if (obj.enabled === false) return false;
  const status = String(obj.status || "").trim().toLowerCase();
  if (status && status !== "active") return false;
  return true;
}

function SkeletonGrid() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Skeleton key={idx} className="h-[150px] rounded-xl" />
      ))}
    </div>
  );
}

const WizardStepObjectives = ({ campaignId, formId, onExit, onSaved, hideFooter = false }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");

  const [allObjectives, setAllObjectives] = useState([]);
  const [selectedObjectiveIds, setSelectedObjectiveIds] = useState([]);

  // Autosave once the step has loaded (the draft must already exist).
  useStepAutosave({
    formId,
    deps: [selectedObjectiveIds],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  const objectives = useMemo(() => (Array.isArray(allObjectives) ? allObjectives : []), [allObjectives]);
  const selectedCount = selectedObjectiveIds.length;

  useEffect(() => {
    if (!formId) {
      setLoading(false);
      return;
    }

    let alive = true;
    setLoading(true);
    setTopError("");

    (async () => {
      try {
        const [objectivesRes, selectedRes] = await Promise.all([
          getAdminObjectives({ page: "1", limit: "200", order: "asc", status: "active" }),
          getAdminFormObjectives(formId),
        ]);
        if (!alive) return;

        const nextAll = normalizeItemsResponse(objectivesRes).filter(isSelectableObjective);
        const nextSelected = normalizeSelectedObjectiveIds(selectedRes);
        const enabledIdSet = new Set(
          nextAll
            .map((o) => String(o?._id || o?.id || "").trim())
            .filter(Boolean)
        );

        setAllObjectives(nextAll);
        setSelectedObjectiveIds(nextSelected.filter((id) => enabledIdSet.has(id)));
      } catch (e) {
        if (!alive) return;
        setAllObjectives([]);
        setSelectedObjectiveIds([]);
        setTopError(getFormErrorMessage(e, "We couldn’t load the objectives. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  function toggleObjective(obj) {
    const id = String(obj?._id || obj?.id || "").trim();
    if (!id) return;
    if (!isSelectableObjective(obj)) return;

    setSelectedObjectiveIds((prev) => {
      const current = Array.isArray(prev) ? prev.map((x) => String(x).trim()).filter(Boolean) : [];
      const has = current.includes(id);
      if (has) return current.filter((x) => x !== id);
      return Array.from(new Set([...current, id]));
    });
  }

  async function save({ goNext, silent = false } = { goNext: false }) {
    if (!silent) setTopError("");

    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }
    if (!formId) {
      if (!silent) toast.error("Finish Basics first.");
      return { ok: false, error: "Finish Basics first." };
    }

    const enabledIdSet = new Set(
      objectives
        .map((o) => String(o?._id || o?.id || "").trim())
        .filter(Boolean)
    );
    const payload = {
      objectiveIds: Array.from(new Set(selectedObjectiveIds.map((x) => String(x).trim()).filter(Boolean))).filter((id) =>
        enabledIdSet.has(id)
      ),
    };

    if (!silent) setSaving(true);
    try {
      await updateAdminFormObjectives(formId, payload);
      if (!silent) toast.success("Objectives saved");
      onSaved?.();

      if (goNext) {
        onExit?.({ nextStep: "addons" });
      }
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the objectives. Please try again.");
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  if (!formId) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Finish Basics first to create the form.
          <div className="mt-4">
            <Button type="button" variant="outline" onClick={() => onExit?.({ nextStep: "basics" })}>
              Back to Basics
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <StepErrorSummary topError={topError} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5">
            Campaign Objectives <span className="text-destructive">*</span>
            <InfoHint text="Select which objectives appear for donors in this form" label="About objectives" />
          </CardTitle>
          <CardAction>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{selectedCount} Selected</span> Out of {objectives.length}
            </div>
          </CardAction>
        </CardHeader>

        <CardContent>
        {loading ? (
          <SkeletonGrid />
        ) : objectives.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No objectives available.</div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {objectives.map((obj) => {
              const id = String(obj?._id || obj?.id || "").trim();
              const selected = id ? selectedObjectiveIds.includes(id) : false;
              const selectable = isSelectableObjective(obj);
              const emoji = String(obj?.iconEmoji || "").trim();
              const name = String(obj?.name || "").trim();
              const desc = String(obj?.description || "").trim();
              const ramadanOnly = Boolean(obj?.ramadanOnly);

              return (
                <Button
                  key={id || name || desc}
                  type="button"
                  variant="outline"
                  onClick={() => toggleObjective(obj)}
                  disabled={!selectable || saving}
                  className={` h-auto w-full flex-col items-stretch gap-4 whitespace-normal rounded-xl p-4 text-left ${
                    selected ? "border-primary/40 bg-primary/5" : "bg-muted/50 hover:bg-background"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-background">
                      <span className="text-base leading-none">{emoji}</span>
                    </div>

                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"
                      }`}
                      aria-hidden="true"
                    >
                      {selected ? <Check className="size-3" /> : null}
                    </div>
                  </div>

                  <div className="mt-3 text-sm font-semibold text-foreground">{name || "Objective"}</div>
                  {desc ? <div className="mt-1 text-xs leading-snug text-muted-foreground">{desc}</div> : null}

                  {ramadanOnly ? (
                    <Badge variant="outline" className="mt-3 w-fit">Ramadan Only</Badge>
                  ) : null}
                </Button>
              );
            })}
          </div>
        )}
        </CardContent>
      </Card>

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        onBack={() => onExit?.({ nextStep: "causes" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepObjectives;
