"use client";

import { useEffect, useState } from "react";
import { getAdminFormPublicDisplay, updateAdminFormPublicDisplay } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import StepErrorSummary from "./StepErrorSummary";
import WizardFooterNav from "./WizardFooterNav";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const DEFAULT_DONATE_BUTTON_LABEL = "Support";
const MAX_LABEL_LENGTH = 40;

/**
 * The API wraps every payload as `{ data: { publicDisplay, sectionsCompleted } }` and the client
 * returns that body as-is. Read it without relying on the exact nesting, so a missing shape can
 * never be mistaken for "everything defaulted to ON".
 */
function readPublicDisplay(res) {
  const d = res?.data?.data || res?.data || {};
  const pd = d?.publicDisplay || d;
  return pd && typeof pd === "object" ? pd : {};
}

function SwitchRow({ title, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-3">
      <div>
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="mt-1 text-xs text-muted-foreground">{description}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

const WizardStepPublicDisplay = ({ campaignId, formId, onExit, onSaved, mode = "all", hideFooter = false }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");

  // Public campaign page display switches — all default ON (the admin opts out).
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [showStartEndDates, setShowStartEndDates] = useState(true);
  const [showAmountRaised, setShowAmountRaised] = useState(true);
  const [showTargetAmount, setShowTargetAmount] = useState(true);
  const [showDonorCount, setShowDonorCount] = useState(true);
  // Blank means "use the default label" (Support) on the public Donate buttons.
  const [donateButtonLabel, setDonateButtonLabel] = useState("");
  // How the marketing opt-in checkbox starts on the donation form.
  const [marketingConsentMode, setMarketingConsentMode] = useState("checked");

  function applyServerValue(pd) {
    // Same rule as before this step existed: never set means ON.
    setShowProgressBar(pd?.showProgressBar !== false);
    setShowStartEndDates(pd?.showStartEndDates !== false);
    setShowAmountRaised(pd?.showAmountRaised !== false);
    setShowTargetAmount(pd?.showTargetAmount !== false);
    setShowDonorCount(pd?.showDonorCount !== false);
    // The API resolves the label, so strip the default back out to keep the field honest about
    // what is actually stored (empty = default).
    const label = String(pd?.donateButtonLabel || "").trim();
    setDonateButtonLabel(label === DEFAULT_DONATE_BUTTON_LABEL ? "" : label);
    const mode = String(pd?.marketingConsentMode || "").trim().toLowerCase();
    setMarketingConsentMode(["checked", "unchecked", "hidden"].includes(mode) ? mode : "checked");
  }

  useEffect(() => {
    if (!formId) {
      setLoading(false);
      return;
    }

    let alive = true;
    setLoading(true);

    (async () => {
      try {
        const res = await getAdminFormPublicDisplay(formId);
        if (!alive) return;
        applyServerValue(readPublicDisplay(res));
      } catch (e) {
        if (!alive) return;
        const msg = getFormErrorMessage(e, "We couldn’t load the public display settings. Please try again.");
        setTopError(msg);
        toast.error(msg);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId]);

  // Same autosave contract as every other step.
  useStepAutosave({
    formId,
    deps: [showProgressBar, showStartEndDates, showAmountRaised, showTargetAmount, showDonorCount, donateButtonLabel, marketingConsentMode],
    regions: [[], [], [], [], [], [], ["marketing"]],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  async function save({ goNext = false, silent = false } = {}) {
    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }
    if (!formId) {
      if (!silent) toast.error("Finish Basics first.");
      return { ok: false, error: "Finish Basics first." };
    }

    if (!silent) {
      setSaving(true);
      setTopError("");
    }
    try {
      // Its own endpoint and its own block, so this can never touch the goals/dates config.
      const res = await updateAdminFormPublicDisplay(formId, {
        showProgressBar: Boolean(showProgressBar),
        showStartEndDates: Boolean(showStartEndDates),
        showAmountRaised: Boolean(showAmountRaised),
        showTargetAmount: Boolean(showTargetAmount),
        showDonorCount: Boolean(showDonorCount),
        donateButtonLabel: String(donateButtonLabel || "").trim(),
        marketingConsentMode,
      });
      // Autosave already has the exact values it sent. Re-applying the response on a silent
      // save can overwrite a newer toggle that was changed while the request was running.
      if (!silent) applyServerValue(readPublicDisplay(res));
      setTopError("");
      if (!silent) toast.success("Public display saved");
      onSaved?.();
      if (goNext) onExit?.({ nextStep: "review" });
      return { ok: true };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the public display settings. Please try again.");
      setTopError(msg);
      if (!silent) {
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

  const controlsDisabled = loading || saving;

  return (
    <div className="space-y-4 md:space-y-6">
      <StepErrorSummary topError={topError} />

      {mode !== "donation" ? (
      <>
      <Card>
        <CardHeader>
          <CardTitle>Public Display</CardTitle>
          <CardDescription>
            Choose what this form&apos;s public page shows. These are display settings only — they never
            change donation data or reporting.
          </CardDescription>
        </CardHeader>

        <CardContent>
        <div className="divide-y overflow-hidden rounded-lg border">
          <SwitchRow
            title="Show Progress Bar"
            description="Render the fundraising progress bar"
            checked={showProgressBar}
            onChange={setShowProgressBar}
            disabled={controlsDisabled}
          />
          <SwitchRow
            title="Show Days Left"
            description="Display how many days are left until the end date"
            checked={showStartEndDates}
            onChange={setShowStartEndDates}
            disabled={controlsDisabled}
          />
          <SwitchRow
            title="Show Amount Raised"
            description="Display the raised total as a number"
            checked={showAmountRaised}
            onChange={setShowAmountRaised}
            disabled={controlsDisabled}
          />
          <SwitchRow
            title="Show Target Amount"
            description="Display the fundraising goal as a number"
            checked={showTargetAmount}
            onChange={setShowTargetAmount}
            disabled={controlsDisabled}
          />
          <SwitchRow
            title="Show Donor Count"
            description="Display the number of donors on the public page and in listings"
            checked={showDonorCount}
            onChange={setShowDonorCount}
            disabled={controlsDisabled}
          />

          {!showAmountRaised ? (
            <div className="bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
              The progress bar is hidden on the public page while <strong>Show Amount Raised</strong> is off — a
              percentage bar would still reveal roughly how much has been raised.
            </div>
          ) : null}

          <div className="bg-muted px-3.5 py-3 text-xs text-muted-foreground">
            Leave the goal empty for an open-ended form — then no progress bar, target or remaining amount is
            shown anywhere.
          </div>
        </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Donate Button</CardTitle>
          <CardDescription>
            The label used on the Donate button, on this form&apos;s public page and in listings.
          </CardDescription>
        </CardHeader>

        <CardContent>
        <div className="space-y-1.5">
          <Label htmlFor="donate-button-label">Button text</Label>
          <Input
            id="donate-button-label"
            value={donateButtonLabel}
            onChange={(e) => setDonateButtonLabel(e.target.value)}
            placeholder={DEFAULT_DONATE_BUTTON_LABEL}
            maxLength={MAX_LABEL_LENGTH}
            disabled={saving}
          />
          <div className="text-xs text-muted-foreground">
            Leave empty to use <span className="font-semibold">{DEFAULT_DONATE_BUTTON_LABEL}</span>. Maximum{" "}
            {MAX_LABEL_LENGTH} characters.
          </div>
        </div>
        </CardContent>
      </Card>
      </>
      ) : null}

      {mode !== "page" ? (
      <Card>
        <CardHeader>
          <CardTitle>Marketing Opt-in</CardTitle>
          <CardDescription>
            The “email updates” checkbox on this form&apos;s donation form.
          </CardDescription>
        </CardHeader>

        <CardContent>
        <div className="max-w-md space-y-1.5">
          <Label>Default state</Label>
          <AdminSelect
            value={marketingConsentMode}
            onChange={setMarketingConsentMode}
            options={[
              { value: "checked", label: "Checked by default (donor can uncheck)" },
              { value: "unchecked", label: "Unchecked by default (donor can check)" },
              { value: "hidden", label: "Hidden (collect no consent)" },
            ]}
            className="w-full"
          />
          <div className="text-xs text-muted-foreground">
            Forms that never set this stay on “Checked by default”. The donor&apos;s final choice is
            stored with every donation.
          </div>
        </div>
        </CardContent>
      </Card>
      ) : null}

      {hideFooter ? null : (
      <WizardFooterNav
        saving={saving}
        onBack={() => onExit?.({ nextStep: "unavailable-page" })}
        onSave={() => save({ goNext: false })}
        onNext={() => save({ goNext: true })}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
};

export default WizardStepPublicDisplay;
