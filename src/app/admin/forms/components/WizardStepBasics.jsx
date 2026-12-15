"use client";

import { useEffect, useRef, useState } from "react";
import { createAdminCampaignForm, getAdminFormBasics, getAdminForms, updateAdminFormBasics } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import useStepAutosave from "../hooks/useStepAutosave";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import FieldError from "./FieldError";
import StepErrorSummary from "./StepErrorSummary";
import RichTextEditor from "./RichTextEditor";
import WizardFooterNav from "./WizardFooterNav";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { SettingsGroup, SettingsRow, SettingsRows } from "./builder/SettingsBlocks";

/* The stored description is HTML. The 500 limit counts the words the admin sees, not the tags. */
function plainTextLength(value) {
  const html = String(value || "");
  const text =
    typeof document === "undefined"
      ? html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ")
      : (() => {
          const el = document.createElement("div");
          el.innerHTML = html;
          return el.textContent || "";
        })();

  return text.replace(/\s+/g, " ").trim().length;
}

function isInternalCampaignId(value) {
  return /^[0-9]+(-[0-9]+)*$/.test(String(value || "").trim());
}

function buildGeneratedInternalCampaignId() {
  const suffix = Math.floor(100 + Math.random() * 900);
  return `1-${suffix}`;
}

function normalizeBasicsResponse(res) {
  return res?.data?.data || res?.data?.item || res?.data?.basics || res?.data || {};
}

// Internal Basics fields hidden from the UI.
//
// These are HIDDEN, not removed: their state, handlers and markup are kept, so re-enabling a field
// is a one-line change here. While hidden they are neither validated nor sent in the payload —
// echoing a stored value back could fail API validation (e.g. a non-numeric fund code) with no
// field on screen to correct, leaving an unfixable "Fix the highlighted fields". Anything already
// saved therefore stays untouched on the server.
// (Fund codes live in their own dedicated place; the separate "Causes" wizard step is unrelated
// and unaffected.)
const HIDDEN_INTERNAL_FIELDS = new Set(["fundCause", "fundCode", "beneficiaryId", "locationId"]);

function isInternalFieldVisible(key) {
  return !HIDDEN_INTERNAL_FIELDS.has(key);
}

const WizardStepBasics = ({ campaignId, initialFormId = "", onExit, onSaved, hideFooter = false }) => {
  const toast = useToast();

  const [formId, setFormId] = useState(String(initialFormId || ""));
  const [loading, setLoading] = useState(Boolean(initialFormId));
  const [saving, setSaving] = useState(false);
  const [topError, setTopError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [showValidation, setShowValidation] = useState(false);

  const [internalCampaignId, setInternalCampaignId] = useState("");
  const [fundCause, setFundCause] = useState("");
  const [fundCode, setFundCode] = useState("");
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [shortDescription, setShortDescription] = useState("");

  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [featured, setFeatured] = useState(false);
  // Listed = shown in public listings. Unlisted stays reachable by direct link and donatable.
  const [listed, setListed] = useState(true);

  // A new complex form creates its draft as soon as the admin starts typing, then normal
  // autosave takes over. These refs stop a second create and persist later edits.
  const creatingRef = useRef(false);
  const autoCreatedRef = useRef(false);

  // Autosave once the draft exists; the draft itself is created automatically when typing starts.
  useStepAutosave({
    formId,
    deps: [
      internalCampaignId,
      fundCause,
      fundCode,
      beneficiaryId,
      locationId,
      shortDescription,
      displayName,
      description,
      featured,
      listed,
    ],
    ready: !loading,
    persist: () => save({ silent: true }),
  });

  const hasInput = Boolean(
    String(shortDescription || "").trim() ||
    String(displayName || "").trim() ||
    String(description || "").trim() ||
    featured ||
    !listed
  );
  const draftSnapshot = `${shortDescription}|${displayName}|${description}|${featured}|${listed}`;

  // Create the draft once the admin starts typing, so they never have to press a Save button
  // just to begin. Debounced so the first request already carries a little of what they typed.
  useEffect(() => {
    if (formId || loading) return undefined;
    if (!campaignId) return undefined;
    if (!String(internalCampaignId || "").trim()) return undefined;
    if (!hasInput) return undefined;
    if (creatingRef.current) return undefined;

    const timer = setTimeout(() => {
      if (creatingRef.current || formId) return;
      creatingRef.current = true;
      void save({ silent: true }).finally(() => {
        creatingRef.current = false;
      });
    }, 600);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId, loading, campaignId, internalCampaignId, hasInput, draftSnapshot]);

  // Catch anything typed while the create request was running, now that the draft has an id.
  useEffect(() => {
    if (!formId || !autoCreatedRef.current) return;
    autoCreatedRef.current = false;
    void save({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId]);

  /**
   * Duplicate-form hint while typing the public name.
   *
   * Deliberately isolated from autosave: `similarForms` is NOT in the autosave deps and this
   * never touches `loading`, so a read-only lookup can't move the baseline or trigger a save.
   * Every setState happens inside the timer callback (never synchronously in the effect).
   */
  const [similarForms, setSimilarForms] = useState([]);

  useEffect(() => {
    const term = String(displayName || "").trim();
    let alive = true;

    const timer = setTimeout(
      async () => {
        if (term.length < 4) {
          if (alive) setSimilarForms([]);
          return;
        }

        try {
          const res = await getAdminForms({ page: "1", limit: "5", q: term });
          if (!alive) return;

          const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
          const currentId = String(formId || "").trim();

          setSimilarForms(
            (Array.isArray(items) ? items : [])
              .filter((f) => String(f?.id || f?._id || "") !== currentId)
              .map((f) => ({
                id: String(f?.id || f?._id || ""),
                name: String(f?.basics?.public?.displayName || f?.name || "Untitled form"),
                campaignId: String(f?.campaignId || f?.campaign?.id || f?.campaign?._id || ""),
                status: String(f?.status || ""),
              }))
              .filter((f) => f.id)
          );
        } catch {
          if (alive) setSimilarForms([]);
        }
      },
      term.length < 4 ? 0 : 400
    );

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [displayName, formId]);

  useEffect(() => {
    if (formId) return;
    if (!campaignId) return;
    if (String(internalCampaignId || "").trim()) return;
    const key = `hc_admin_form_internal_campaign_id:${String(campaignId).trim()}`;
    try {
      const existing = String(sessionStorage.getItem(key) || "").trim();
      if (existing) {
        setInternalCampaignId(existing);
        return;
      }
      const next = buildGeneratedInternalCampaignId();
      sessionStorage.setItem(key, next);
      setInternalCampaignId(next);
    } catch {
      setInternalCampaignId(buildGeneratedInternalCampaignId());
    }
  }, [formId, campaignId, internalCampaignId]);

  useEffect(() => {
    if (!formId) return;
    let alive = true;
    setLoading(true);
    setTopError("");
    (async () => {
      try {
        const res = await getAdminFormBasics(formId);
        if (!alive) return;
        const d = normalizeBasicsResponse(res);
        const internal = d?.internal || {};
        const pub = d?.public || {};

        setInternalCampaignId(String(internal?.campaignId || ""));
        setFundCause(String(internal?.fundCause || ""));
        setFundCode(String(internal?.fundCode ?? ""));
        setBeneficiaryId(String(internal?.beneficiaryId ?? ""));
        setShortDescription(String(internal?.shortDescription || ""));
        setLocationId(String(internal?.locationId || ""));

        setDisplayName(String(pub?.displayName || ""));
        setDescription(String(pub?.description || ""));
        setFeatured(Boolean(pub?.featured));
        // Defaults ON when never set.
        setListed(pub?.listed !== false);
      } catch (e) {
        if (!alive) return;
        setTopError(getFormErrorMessage(e, "We couldn’t load this form. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [formId]);

  function validate() {
    const errors = {};

    // These four are hidden from the UI, so they can never be edited. They are only included while
    // they are actually rendered: echoing a stale value back would fail API validation with nothing
    // on screen to correct, which is what made "Fix the highlighted fields" unfixable.
    const internal = {
      campaignId: String(internalCampaignId || "").trim(),
      shortDescription: String(shortDescription || "").trim(),
      ...(isInternalFieldVisible("fundCause") ? { fundCause: String(fundCause || "").trim() } : {}),
      ...(isInternalFieldVisible("fundCode") ? { fundCode: String(fundCode || "").trim() } : {}),
      ...(isInternalFieldVisible("beneficiaryId") ? { beneficiaryId: String(beneficiaryId || "").trim() } : {}),
      ...(isInternalFieldVisible("locationId") ? { locationId: String(locationId || "").trim() } : {}),
    };

    const pub = {
      displayName: String(displayName || "").trim(),
      description: String(description || "").trim(),
      featured: Boolean(featured),
      listed: Boolean(listed),
    };

    if (!internal.campaignId) errors["internal.campaignId"] = "The form ID was not generated. Refresh the page and try again.";
    else if (internal.campaignId.length > 32) errors["internal.campaignId"] = "Use 32 characters or fewer.";
    else if (!isInternalCampaignId(internal.campaignId)) errors["internal.campaignId"] = "Use only numbers and dashes, like 1-767.";

    if (!internal.shortDescription) errors["internal.shortDescription"] = "Enter a short description.";
    else if (internal.shortDescription.length > 200) errors["internal.shortDescription"] = "Use 200 characters or fewer.";

    if (!pub.displayName) errors["public.displayName"] = "Enter a display name.";
    else if (pub.displayName.length < 3) errors["public.displayName"] = "Use at least 3 characters.";
    else if (pub.displayName.length > 80) errors["public.displayName"] = "Use 80 characters or fewer.";

    if (pub.description && plainTextLength(pub.description) > 500) errors["public.description"] = "Use 500 characters or fewer.";

    const publicPayload = {
      displayName: pub.displayName,
      // Keep '' (cleared) rather than dropping the key — an omitted description means
      // "leave unchanged", so clearing it would otherwise never save.
      description: pub.description ?? undefined,
      // Always send the booleans — `false || undefined` would drop the key and leave the switch on.
      featured: pub.featured,
      listed: pub.listed,
    };

    // The create endpoint needs a campaign type and category list. These are edited in the
    // separate "Campaign details" section once the draft exists, so a new draft starts plain.
    if (!formId) {
      publicPayload.campaignType = "normal";
      publicPayload.categoryIds = [];
    }

    const payload = { internal, public: publicPayload };

    return { errors, payload };
  }

  async function save({ goNext = false, silent = false } = {}) {
    if (!silent) setTopError("");

    const hadErrors = Object.keys(shownErrors).length > 0;
    const { errors, payload } = validate();
    // Show the live validation result after the first failed attempt. Fixing one field removes
    // only that field's error; every remaining error stays visible.
    if (!silent && (goNext || hadErrors)) setShowValidation(true);

    /* Save Draft keeps whatever is filled in. Only Next asks for the required fields. */
    if (goNext && Object.keys(errors).length) {
      if (!silent) toast.error("Check the highlighted fields below.");
      return { ok: false, error: "Check the highlighted fields below." };
    }

    if (!campaignId) {
      if (!silent) toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return { ok: false, error: "This form is not linked to a campaign." };
    }

    if (!silent) setSaving(true);
    try {
      if (!formId) {
        const res = await createAdminCampaignForm(campaignId, payload);
        const createdId =
          res?.data?.formId || res?.data?.id || res?.data?.data?.formId || res?.data?.data?.id || res?.formId || res?.id;
        if (createdId) {
          autoCreatedRef.current = true;
          setFormId(String(createdId));
        }
        onSaved?.(createdId || null);
        setFieldErrors({});
        if (!silent) toast.success("Basics saved");
        return { ok: true, formId: createdId || null };
      }

      await updateAdminFormBasics(formId, payload);
      onSaved?.(formId);
      setFieldErrors({});
      if (!silent) toast.success("Basics saved");
      return { ok: true, formId };
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t save the basics. Please try again.");
      if (!silent) {
        setTopError(msg);

        const nextErrors = {};
        const rawMessage = String(e?.message || "");
        const code = String(e?.code || "");
        if (code === "FUND_CODE_IN_USE" || rawMessage.includes("FUND_CODE_IN_USE")) {
          nextErrors["internal.fundCode"] = "This cause code is already used. Choose a different one.";
        }
        if (code === "BENEFICIARY_ID_IN_USE" || rawMessage.includes("BENEFICIARY_ID_IN_USE")) {
          nextErrors["internal.beneficiaryId"] = "This beneficiary ID is already used. Choose a different one.";
        }
        if (Object.keys(nextErrors).length) {
          setFieldErrors((prev) => ({ ...(prev || {}), ...nextErrors }));
        }

        toast.error(msg);
      }
      return { ok: false, error: msg };
    } finally {
      if (!silent) setSaving(false);
    }
  }

  async function handleNext() {
    const res = await save({ goNext: true });
    if (!res.ok) return;
    const nextFormId = String(res.formId || formId || "").trim();
    toast.success("Basics complete");
    onExit?.({ nextStep: "goals-dates", formId: nextFormId || undefined });
  }

  const liveErrors = showValidation ? validate().errors : {};
  const shownErrors = { ...liveErrors, ...fieldErrors };

  if (loading) {
    return (
      <div className="space-y-4 md:space-y-6">
        <Card className="gap-4 p-4 md:p-5">
          <Skeleton className="h-6 w-1/3" />
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
        </Card>
        <Card className="gap-4 p-4 md:p-5">
          <Skeleton className="h-6 w-1/3" />
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-28 rounded-lg" />
            <Skeleton className="h-28 rounded-lg" />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <StepErrorSummary topError={topError} errors={[shownErrors]} />

      <SettingsGroup
        title="Internal basics"
        description="Internal configuration used by the admin system."
        aside={formId ? <span className="text-xs text-muted-foreground">Form ID: {formId}</span> : null}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Internal Form ID</Label>
            <Input
              value={internalCampaignId}
              placeholder="Generating..."
              className="bg-muted text-muted-foreground"
              readOnly
              disabled={saving}
            />
            <FieldError message={shownErrors["internal.campaignId"]} />
          </div>

          {isInternalFieldVisible("fundCause") ? (
            <div className="space-y-1.5">
              <Label>
                Fund Cause <span className="text-destructive">*</span>
              </Label>
              <Input
                value={fundCause}
                onChange={(e) => setFundCause(e.target.value)}
                placeholder="e.g. Child Sponsorship Program"
                disabled={saving}
              />
              <FieldError message={shownErrors["internal.fundCause"]} />
            </div>
          ) : null}

          {isInternalFieldVisible("fundCode") ? (
            <div className="space-y-1.5">
              <Label>
                Cause Code <span className="text-destructive">*</span>
              </Label>
              <Input
                value={fundCode}
                onChange={(e) => setFundCode(e.target.value)}
                placeholder="digits only"
                disabled={saving}
              />
              <FieldError message={shownErrors["internal.fundCode"]} />
            </div>
          ) : null}

          {isInternalFieldVisible("beneficiaryId") ? (
            <div className="space-y-1.5">
              <Label>
                Beneficiary ID <span className="text-destructive">*</span>
              </Label>
              <Input
                value={beneficiaryId}
                onChange={(e) => setBeneficiaryId(e.target.value)}
                placeholder="digits only"
                disabled={saving}
              />
              <FieldError message={shownErrors["internal.beneficiaryId"]} />
            </div>
          ) : null}

          {isInternalFieldVisible("locationId") ? (
            <div className="space-y-1.5">
              <Label>
                Location/Form Used <span className="text-destructive">*</span>
              </Label>
              <Input
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                placeholder="Location ID"
                disabled={saving}
              />
              <FieldError message={shownErrors["internal.locationId"]} />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label>
              Short Description <span className="text-destructive">*</span>
            </Label>
            <Input
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Short description"
              disabled={saving}
            />
            <div className="flex items-center justify-between gap-3">
              <FieldError message={shownErrors["internal.shortDescription"]} />
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">{Math.min(200, String(shortDescription || "").length)}/200</span>
            </div>
          </div>
        </div>
      </SettingsGroup>

      <Separator />

      <SettingsGroup
        title="Public basics"
        description="Public-facing information for this form."
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-1.5">
              <Label htmlFor="basics-display-name">
                Display Name (Public) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="basics-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Form display name"
                disabled={saving}
              />
              <FieldError message={shownErrors["public.displayName"]} />
            </div>

            {similarForms.length > 0 ? (
              <Alert className="border-amber-300 bg-amber-50">
                <AlertDescription className="space-y-2 text-amber-900">
                  <div className="text-sm font-semibold">
                    A similar form already exists: {similarForms[0].name}
                  </div>
                  <p className="text-xs">
                    Review it before you continue, so you don&apos;t create a duplicate. This is only a
                    suggestion — you can still save this form.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {similarForms.map((f) => {
                      const href = f.campaignId
                        ? `/admin/forms/new?step=basics&campaignId=${encodeURIComponent(f.campaignId)}&formId=${encodeURIComponent(f.id)}`
                        : "/admin/forms";
                      return (
                        <Button
                          key={f.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(href, "_blank", "noopener,noreferrer")}
                        >
                          {f.name}
                          {f.status ? <span className="text-xs font-medium text-amber-700">({f.status})</span> : null}
                        </Button>
                      );
                    })}
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label>Description</Label>
              <RichTextEditor
                value={description}
                onChange={setDescription}
                placeholder="Optional description (max 500 characters)"
                disabled={saving}
              />
              <div className="text-xs text-muted-foreground">
                {Math.min(500, plainTextLength(description))}/500 characters
              </div>
              <FieldError message={shownErrors["public.description"]} />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div>
              <div className="mb-1 text-sm font-medium text-foreground">Visibility</div>
              <SettingsRows>
                <SettingsRow
                  title="Featured"
                  description="Mark this form as featured (optional)."
                  control={<Switch checked={featured} onCheckedChange={setFeatured} disabled={saving} />}
                />
                <SettingsRow
                  title="Listed"
                  description={
                    <>
                      Listed forms appear in public listings. <strong>Unlisted</strong> forms are reachable
                      only by direct link — the page stays live and can still take donations.
                    </>
                  }
                  control={<Switch checked={listed} onCheckedChange={setListed} disabled={saving} />}
                />
              </SettingsRows>
            </div>
          </div>
        </div>
      </SettingsGroup>

      {hideFooter ? null : (
      <WizardFooterNav
        backDisabled
        saving={saving}
        onBack={() => onExit?.()}
        onSave={save}
        onNext={handleNext}
        previewHref={formId ? `/admin/forms/preview/1?formId=${encodeURIComponent(formId)}` : ""}
        nextLabel="Next"
      />
      )}
    </div>
  );
}
export default WizardStepBasics;
