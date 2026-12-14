"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { getAdminAddOns, getAdminFormAddons, updateAdminFormAddons } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import WizardFooterNav from "./WizardFooterNav";
import StepErrorSummary from "./StepErrorSummary";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function normalizeItemsResponse(res) {
  const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
}

function normalizeSelectedAddOnIds(res) {
  const raw =
    res?.data?.addOnIds ||
    res?.data?.data?.addOnIds ||
    res?.addOnIds ||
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

function isSelectableAddOn(addon) {
  if (!addon) return false;
  if (addon.enabled === false) return false;
  const status = String(addon.status || "").trim().toLowerCase();
  if (status && status !== "active") return false;
  return true;
}

function formatAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  if (Number.isInteger(n)) return `$${n}`;
  return `$${n.toFixed(2)}`;
}

function pricingTypeLabel(type) {
  const t = String(type || "").trim().toLowerCase();
  if (t === "fixed") return "Fixed";
  if (t === "formula") return "Formula";
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

function SkeletonGrid() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <Skeleton key={idx} className="h-[190px] rounded-xl" />
      ))}
    </div>
  );
}

const WizardStepAddons = ({ campaignId, formId, onExit, onSaved, backStep, hideFooter = false }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");

  const [allAddons, setAllAddons] = useState([]);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState([]);

  // Autosave once the step has loaded (the draft must already exist).
  useStepAutosave({
    formId,
    deps: [selectedAddOnIds],
    regions: [["addons"]],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  const addons = useMemo(() => (Array.isArray(allAddons) ? allAddons : []), [allAddons]);
  const selectedCount = selectedAddOnIds.length;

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
        const [addOnsRes, selectedRes] = await Promise.all([
          getAdminAddOns({ page: "1", limit: "200", order: "asc", status: "active", enabled: "true" }),
          getAdminFormAddons(formId),
        ]);
        if (!alive) return;

        const nextAll = normalizeItemsResponse(addOnsRes).filter(isSelectableAddOn);
        const nextSelected = normalizeSelectedAddOnIds(selectedRes);
        const enabledIdSet = new Set(
          nextAll
            .map((a) => String(a?._id || a?.id || "").trim())
            .filter(Boolean)
        );

        setAllAddons(nextAll);
        setSelectedAddOnIds(nextSelected.filter((id) => enabledIdSet.has(id)));
      } catch (e) {
        if (!alive) return;
        setAllAddons([]);
        setSelectedAddOnIds([]);
        setTopError(getFormErrorMessage(e, "We couldn’t load the add-ons. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  function toggleAddOn(addon) {
    const id = String(addon?._id || addon?.id || "").trim();
    if (!id) return;
    if (!isSelectableAddOn(addon)) return;

    setSelectedAddOnIds((prev) => {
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
      addons
        .map((a) => String(a?._id || a?.id || "").trim())
        .filter(Boolean)
    );
    const payload = {
      addOnIds: Array.from(new Set(selectedAddOnIds.map((x) => String(x).trim()).filter(Boolean))).filter((id) =>
        enabledIdSet.has(id)
      ),
    };

    if (!silent) setSaving(true);
    try {
      await updateAdminFormAddons(formId, payload);
      if (!silent) toast.success("Add-ons saved");
      onSaved?.();

      if (goNext) {
        onExit?.({ nextStep: "media" });
      }
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the add-ons. Please try again.");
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
          <CardTitle>Optional Add-ons</CardTitle>
          <CardDescription>Select which add-ons donors can include with this form</CardDescription>
          <CardAction>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{selectedCount} Selected</span> Out of {addons.length}
            </div>
          </CardAction>
        </CardHeader>

        <CardContent>
        {loading ? (
          <SkeletonGrid />
        ) : addons.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No add-ons available.</div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {addons.map((addon) => {
              const id = String(addon?._id || addon?.id || "").trim();
              const selected = id ? selectedAddOnIds.includes(id) : false;
              const selectable = isSelectableAddOn(addon);

              const emoji = String(addon?.iconEmoji || "").trim();
              const name = String(addon?.addonName || addon?.name || "").trim();
              const desc = String(addon?.shortDescription || "").trim();
              const amountFieldLabel = String(addon?.amountFieldLabel || "Amount").trim();
              const amount = addon?.amount;
              const labelUnderAmount = String(addon?.labelUnderAmount || "").trim();

              const pricing = addon?.pricing || {};
              const pricingType = String(pricing?.type || "").trim().toLowerCase();
              const baseUnitAmount = pricing?.baseUnitAmount;

              return (
                <Button
                  key={id || name || desc}
                  type="button"
                  variant="outline"
                  aria-pressed={selected}
                  onClick={() => toggleAddOn(addon)}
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

                  <div className="mt-3 text-sm font-semibold text-foreground">{name || "Add-on"}</div>
                  {desc ? <div className="mt-1 text-xs leading-snug text-muted-foreground">{desc}</div> : null}

                  <div className="mt-3 rounded-lg border bg-background px-3 py-2">
                    <div className="text-xs font-semibold text-foreground">{amountFieldLabel}</div>
                    {pricingType === "formula" ? (
                      <div className="mt-1 text-sm font-semibold text-foreground">
                        Base: {formatAmount(baseUnitAmount)} • Formula pricing
                      </div>
                    ) : (
                      <div className="mt-1 text-base font-medium text-foreground">{formatAmount(amount)}</div>
                    )}
                    {labelUnderAmount ? <div className="mt-1 text-xs text-muted-foreground">{labelUnderAmount}</div> : null}
                  </div>

                  {pricingType ? (
                    <Badge variant="outline" className="mt-3 w-fit">{pricingTypeLabel(pricingType)}</Badge>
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
        onBack={() => onExit?.({ nextStep: backStep || "objectives" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepAddons;
