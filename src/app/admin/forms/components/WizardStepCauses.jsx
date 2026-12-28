"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { getAdminCauses, getAdminDesignations, getAdminFormCauses, updateAdminFormCauses } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import WizardFooterNav from "./WizardFooterNav";
import StepErrorSummary from "./StepErrorSummary";
import useStepAutosave from "../hooks/useStepAutosave";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsGroup } from "./builder/SettingsBlocks";

function normalizeItemsResponse(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

function normalizeSelectedCauseIds(res) {
  const raw =
    res?.data?.causeIds ||
    res?.data?.data?.causeIds ||
    res?.causeIds ||
    res?.data?.items ||
    res?.data?.data?.items ||
    res?.items ||
    [];

  const list = Array.isArray(raw) ? raw : [];
  const ids = list
    .map((x) => (typeof x === "string" ? x : x?._id || x?.id))
    .map((x) => String(x || "").trim())
    .filter(Boolean);

  return Array.from(new Set(ids));
}

function isSelectableCause(cause) {
  if (!cause) return false;
  if (cause.enabled === false) return false;
  const status = String(cause.status || "").trim().toLowerCase();
  if (status && status !== "active") return false;
  return true;
}

// The form's designations come back as a flat `designationIds` list, independent of the causes.
function normalizeSelectedDesignationIds(res) {
  const raw =
    res?.data?.designationIds ||
    res?.data?.data?.designationIds ||
    res?.designationIds ||
    [];
  const list = Array.isArray(raw) ? raw : [];
  return Array.from(
    new Set(
      list
        .map((x) => (typeof x === "string" ? x : x?._id || x?.id))
        .map((x) => String(x || "").trim())
        .filter(Boolean)
    )
  );
}

function SkeletonGrid({ columns = 3, list = false }) {
  if (list) {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {Array.from({ length: 4 }).map((_, idx) => (
        <Skeleton key={idx} className="h-[120px] rounded-xl" />
      ))}
    </div>
  );
}

const WizardStepCauses = ({ campaignId, formId, onExit, onSaved, mode = "all", hideFooter = false }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");

  const [allCauses, setAllCauses] = useState([]);
  const [selectedCauseIds, setSelectedCauseIds] = useState([]);
  const [allDesignations, setAllDesignations] = useState([]);
  const [selectedDesignationIds, setSelectedDesignationIds] = useState([]);

  const causes = useMemo(() => (Array.isArray(allCauses) ? allCauses : []), [allCauses]);
  const designations = useMemo(() => (Array.isArray(allDesignations) ? allDesignations : []), [allDesignations]);
  const selectedDesignationIdSet = useMemo(
    () => new Set(selectedDesignationIds.map((id) => String(id).trim()).filter(Boolean)),
    [selectedDesignationIds]
  );
  const selectedCount = selectedCauseIds.length;
  const selectedDesignationCount = selectedDesignationIds.length;

  // Autosave once the step has loaded (the draft must already exist).
  useStepAutosave({
    formId,
    deps: [selectedCauseIds, selectedDesignationIds],
    regions: [["causes"], ["causes"]],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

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
        const [causesRes, selectedRes, designationsRes] = await Promise.all([
          getAdminCauses({ page: "1", limit: "200", order: "asc", status: "active", enabled: "true" }),
          getAdminFormCauses(formId),
          getAdminDesignations({ page: "1", limit: "200", order: "asc", status: "active" }),
        ]);
        if (!alive) return;

        const nextAll = normalizeItemsResponse(causesRes).filter(isSelectableCause);
        const nextSelected = normalizeSelectedCauseIds(selectedRes);
        const enabledIdSet = new Set(
          nextAll
            .map((c) => String(c?._id || c?.id || "").trim())
            .filter(Boolean)
        );

        setAllCauses(nextAll);
        setSelectedCauseIds(nextSelected.filter((id) => enabledIdSet.has(id)));
        setAllDesignations(normalizeItemsResponse(designationsRes));
        setSelectedDesignationIds(normalizeSelectedDesignationIds(selectedRes));
      } catch (e) {
        if (!alive) return;
        setAllCauses([]);
        setSelectedCauseIds([]);
        setAllDesignations([]);
        setSelectedDesignationIds([]);
        setTopError(getFormErrorMessage(e, "We couldn’t load the funds. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  function toggleCauseId(cause) {
    const id = String(cause?._id || cause?.id || "").trim();
    if (!id) return;
    if (!isSelectableCause(cause)) return;

    setSelectedCauseIds((prev) => {
      const current = Array.isArray(prev) ? prev.map((x) => String(x).trim()).filter(Boolean) : [];
      const has = current.includes(id);
      if (has) return current.filter((x) => x !== id);
      return Array.from(new Set([...current, id]));
    });
  }

  function toggleDesignationId(designation) {
    const id = String(designation?._id || designation?.id || "").trim();
    if (!id) return;

    setSelectedDesignationIds((prev) => {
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
      causes
        .map((c) => String(c?._id || c?.id || "").trim())
        .filter(Boolean)
    );
    const selectedIds = Array.from(new Set(selectedCauseIds.map((x) => String(x).trim()).filter(Boolean))).filter((id) =>
      enabledIdSet.has(id)
    );
    const enabledDesignationIdSet = new Set(
      designations
        .map((d) => String(d?._id || d?.id || "").trim())
        .filter(Boolean)
    );
    const selectedDesignationIdsToSave = Array.from(
      new Set(selectedDesignationIds.map((x) => String(x).trim()).filter(Boolean))
    ).filter((id) => enabledDesignationIdSet.has(id));

    const payload = {
      causeIds: selectedIds,
      // Optional, flat and independent of the cause selection.
      designationIds: selectedDesignationIdsToSave,
    };

    if (!silent) setSaving(true);
    try {
      await updateAdminFormCauses(formId, payload);
      if (!silent) toast.success("Funds saved");
      onSaved?.();

      if (goNext) {
        onExit?.({ nextStep: "objectives" });
      }
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the funds. Please try again.");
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

      {mode !== "page" ? (
      <SettingsGroup
        title={<>Allowed donation funds <span className="text-destructive">*</span></>}
        info="Select which donation funds apply to this form."
        aside={
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{selectedCount} selected</span> of {causes.length}
          </span>
        }
      >
        {loading ? (
          <SkeletonGrid list />
        ) : causes.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">No funds available.</div>
        ) : (
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {causes.map((cause) => {
              const id = String(cause?._id || cause?.id || "").trim();
              const selected = id ? selectedCauseIds.includes(id) : false;
              const selectable = isSelectableCause(cause);
              const emoji = String(cause?.iconEmoji || "").trim();
              const name = String(cause?.name || "").trim();
              const desc = String(cause?.description || "").trim();
              const zakatEligible = Boolean(cause?.zakatEligible);

              return (
                <Button
                  key={id || name || desc}
                  type="button"
                  variant="outline"
                  aria-pressed={selected}
                  onClick={() => toggleCauseId(cause)}
                  disabled={!selectable || saving}
                  className={`h-auto w-full justify-between gap-3 whitespace-normal rounded-xl p-3 text-left ${
                    selected ? "border-primary/40 bg-primary/5" : "bg-muted/50 hover:bg-background"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-background">
                      <span className="text-base leading-none">{emoji}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{name || "Fund"}</span>
                        {cause?.fundCode ? <Badge variant="secondary">{cause.fundCode}</Badge> : null}
                      </div>
                      {desc ? <div className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted-foreground">{desc}</div> : null}
                      <Badge variant="outline" className="mt-1.5 w-fit">
                        {zakatEligible ? "Zakat Eligible" : "Not Zakat Eligible"}
                      </Badge>
                    </div>
                  </div>

                  <div
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selected ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background"
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? <Check className="size-3" /> : null}
                  </div>
                </Button>
              );
            })}
          </div>
        )}
      </SettingsGroup>
      ) : null}

      {mode !== "donation" ? (
      <SettingsGroup
        title="Allowed designations"
        description="Optional. Select one or more designations; they are independent of the funds above."
        aside={
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{selectedDesignationCount} selected</span> of {designations.length}
          </span>
        }
      >
        {loading ? (
          <SkeletonGrid columns={mode === "page" ? 4 : 3} />
        ) : designations.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">No designations available.</div>
        ) : (
          <div className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${mode === "page" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {designations.map((designation) => {
              const id = String(designation?._id || designation?.id || "").trim();
              const selected = id ? selectedDesignationIdSet.has(id) : false;
              const code = String(designation?.code || "").trim();
              const name = String(designation?.name || "").trim();

              return (
                <Button
                  key={id || code || name}
                  type="button"
                  variant="outline"
                  onClick={() => toggleDesignationId(designation)}
                  disabled={!id || saving}
                  className={` h-auto w-full flex-col items-stretch gap-4 whitespace-normal rounded-xl p-3.5 text-left ${
                    selected ? "border-primary/40 bg-primary/5" : "bg-muted/50 hover:bg-background"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-9 min-w-9 items-center justify-center rounded-lg border bg-background px-2">
                      <span className="text-xs font-semibold text-foreground">{code || "—"}</span>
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

                  <div className="mt-3 text-sm font-semibold text-foreground">{name || "Designation"}</div>
                </Button>
              );
            })}
          </div>
        )}
      </SettingsGroup>
      ) : null}

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        onBack={() => onExit?.({ nextStep: "goals-dates" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepCauses;
