"use client";

import { useEffect, useState } from "react";
import { getAdminFormUnavailablePage, updateAdminFormUnavailablePage } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import FieldError from "./FieldError";
import StepErrorSummary from "./StepErrorSummary";
import WizardFooterNav from "./WizardFooterNav";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function normalizeUnavailableResponse(res) {
  const d = res?.data?.data || res?.data || {};
  const up = d?.unavailablePage || d;
  return up && typeof up === "object" ? up : {};
}

function isValidButtonUrl(value) {
  const s = String(value || "").trim();
  if (!s) return true;
  return /^(https?:\/\/|\/)/.test(s);
}

function textOrEmpty(value) {
  return String(value ?? "");
}

const WizardStepUnavailable = ({ campaignId, formId, onExit, onSaved, hideFooter = false }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");
  const [showValidation, setShowValidation] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [primaryLabel, setPrimaryLabel] = useState("");
  const [primaryUrl, setPrimaryUrl] = useState("");
  const [secondaryLabel, setSecondaryLabel] = useState("");
  const [secondaryUrl, setSecondaryUrl] = useState("");

  function applyServerValue(up) {
    setTitle(textOrEmpty(up?.title));
    setDescription(textOrEmpty(up?.description));
    setPrimaryLabel(textOrEmpty(up?.primaryButton?.label));
    setPrimaryUrl(textOrEmpty(up?.primaryButton?.url));
    setSecondaryLabel(textOrEmpty(up?.secondaryButton?.label));
    setSecondaryUrl(textOrEmpty(up?.secondaryButton?.url));
  }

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
        const res = await getAdminFormUnavailablePage(formId);
        if (!alive) return;
        applyServerValue(normalizeUnavailableResponse(res));
      } catch (e) {
        if (!alive) return;
        setTopError(getFormErrorMessage(e, "We couldn’t load this page. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  // Same autosave contract as every other step: all editable fields are deps, and the
  // silent save runs the real PATCH + re-read.
  useStepAutosave({
    formId,
    deps: [title, description, primaryLabel, primaryUrl, secondaryLabel, secondaryUrl],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  function validate() {
    const errors = {};
    const values = { title: title.trim(), description: description.trim() };

    const buttons = [
      ["primaryButton", primaryLabel.trim(), primaryUrl.trim()],
      ["secondaryButton", secondaryLabel.trim(), secondaryUrl.trim()],
    ];
    for (const [key, label, url] of buttons) {
      if (Boolean(label) !== Boolean(url)) {
        errors[key] = "Add both a label and a link, or leave both empty.";
        continue;
      }
      if (url && !isValidButtonUrl(url)) {
        errors[`${key}.url`] = "Enter a full link or a path starting with /.";
      }
    }

    const payload = {
      title: values.title,
      description: values.description,
      primaryButton: { label: primaryLabel.trim(), url: primaryUrl.trim() },
      secondaryButton: { label: secondaryLabel.trim(), url: secondaryUrl.trim() },
    };

    return { errors, payload };
  }

  async function save({ goNext = false, silent = false } = {}) {
    if (!silent) setTopError("");

    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }
    if (!formId) {
      if (!silent) toast.error("Finish Basics first.");
      return { ok: false, error: "Finish Basics first." };
    }

    const hadErrors = Object.keys(shownErrors).length > 0;
    const { errors, payload } = validate();
    if (!silent && (goNext || hadErrors)) setShowValidation(true);

    /* Save Draft and autosave keep what is filled in. Only Next asks for the required fields. */
    if (goNext && Object.keys(errors).length) {
      if (!silent) toast.error("Check the highlighted fields below.");
      return { ok: false, error: "Check the highlighted fields below." };
    }

    if (!silent) setSaving(true);
    try {
      const res = await updateAdminFormUnavailablePage(formId, payload);
      // Autosave already has the values it sent; only a manual save needs the server copy.
      if (!silent) applyServerValue(normalizeUnavailableResponse(res));
      if (!silent) toast.success("Unavailable page saved");
      onSaved?.();
      if (goNext) onExit?.({ nextStep: "public-display" });
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save this page. Please try again.");
      if (!silent) {
        setTopError(msg);
        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  const shownErrors = showValidation ? validate().errors : {};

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
      <StepErrorSummary topError={topError} errors={shownErrors} />

      <Card>
        <CardHeader>
          <CardTitle>Unavailable Page</CardTitle>
          <CardDescription>
            Shown on the public page while this form is not published. Optional — sensible defaults are
            used when left empty.
          </CardDescription>
        </CardHeader>

        <CardContent>
        <div className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="unavailable-title">Title</Label>
            <Input
              id="unavailable-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Campaign currently unavailable"
              maxLength={120}
              disabled={saving}
            />
            <FieldError message={shownErrors.title} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unavailable-description">Description</Label>
            <Textarea
              id="unavailable-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="This campaign is not currently accepting donations."
              maxLength={500}
              disabled={saving}
              className="min-h-30 resize-none"
            />
            <FieldError message={shownErrors.description} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="unavailable-primary-label">Primary Button Label</Label>
              <Input
                id="unavailable-primary-label"
                value={primaryLabel}
                onChange={(e) => setPrimaryLabel(e.target.value)}
                placeholder="Go to Homepage"
                maxLength={60}
                disabled={saving}
              />
              <FieldError message={shownErrors.primaryButton} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unavailable-primary-url">Primary Button URL</Label>
              <Input
                id="unavailable-primary-url"
                value={primaryUrl}
                onChange={(e) => setPrimaryUrl(e.target.value)}
                placeholder="/"
                maxLength={500}
                disabled={saving}
              />
              <FieldError message={shownErrors["primaryButton.url"]} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="unavailable-secondary-label">Secondary Button Label</Label>
              <Input
                id="unavailable-secondary-label"
                value={secondaryLabel}
                onChange={(e) => setSecondaryLabel(e.target.value)}
                placeholder="View Other Campaigns"
                maxLength={60}
                disabled={saving}
              />
              <FieldError message={shownErrors.secondaryButton} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="unavailable-secondary-url">Secondary Button URL</Label>
              <Input
                id="unavailable-secondary-url"
                value={secondaryUrl}
                onChange={(e) => setSecondaryUrl(e.target.value)}
                placeholder="/campaigns"
                maxLength={500}
                disabled={saving}
              />
              <FieldError message={shownErrors["secondaryButton.url"]} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            Use a full link or a path starting with <span className="font-semibold">/</span>.
            Leave a button fully empty to hide it.
          </div>
        </div>
        </CardContent>
      </Card>

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        onBack={() => onExit?.({ nextStep: "media" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
};

export default WizardStepUnavailable;
