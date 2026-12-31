"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  getAdminCampaignReport,
  getAdminFormById,
  getAdminFormReview,
  getAdminFormSimple,
  unpublishAdminForm,
} from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { formatCurrency } from "@/utils/helpers";
import StatusPill from "../components/StatusPill";
import SimpleFormPageClient from "../simple/new/SimpleFormPageClient";
import WizardPageClient from "../new/WizardPageClient";
import FormPublishReview from "./components/FormPublishReview";
import FormEditorGuardProvider, { useFormEditorGuard } from "../components/FormEditorGuardProvider";
import { isFormLockedStatus, useWizardFormStatus, WizardFormStatusProvider } from "../components/WizardFormStatus";
import { takePreviewRegions } from "../preview/previewChangeBus";
import { builderSectionForRegion } from "../preview/previewRegions";
import WizardStepBasics from "../components/WizardStepBasics";
import BasicsCampaignSection from "../components/BasicsCampaignSection";
import WizardStepGoalsDates from "../components/WizardStepGoalsDates";
import WizardStepCauses from "../components/WizardStepCauses";
import WizardStepPublicDisplay from "../components/WizardStepPublicDisplay";
import WizardStepMedia from "../components/WizardStepMedia";
import WizardStepUnavailable from "../components/WizardStepUnavailable";
import MissingSectionsNotice from "../components/builder/MissingSectionsNotice";
import { DETAILS_SECTION_META, SectionHeader, refineCampaignDetailsErrors, routeGoalAmountErrors, sectionErrorMessages, sectionStatusMeta } from "../components/builder/sectionMeta";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { CheckCircle2, ChevronLeft, ExternalLink, FileText, Lock, Maximize2, Minimize2, Monitor, RefreshCw, Smartphone } from "lucide-react";
import { cn } from "cn";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "details", label: "Form details" },
  { value: "edit", label: "Visual builder" },
  { value: "review", label: "Review & Publish" },
];

const CREATE_TABS = TABS.filter((item) => item.value !== "overview");
const SIMPLE_TABS = TABS.filter((item) => item.value !== "details" && item.value !== "review");

const SECTION_KEYS = {
  simple: ["basics", "goalsDates", "causes"],
  complex: ["basics", "goalsDates", "causes", "objectives", "addons", "media"],
};

// Builder sections that can block Review & Publish, and the step where each one is edited.
const BUILDER_REQUIRED_SECTIONS = [
  { key: "amount", step: "gift", title: "Amounts, fees & currencies", message: "Set the currency and the minimum donation." },
  { key: "recurring", step: "gift", title: "Recurring donations", message: "Add at least one preset, or turn off recurring donations." },
  { key: "causes", step: "gift", title: "Funds", message: "Choose at least one fund." },
  { key: "objectives", step: "gift", title: "Objectives", message: "Choose at least one objective." },
];
const MISSING_NOTICE_ID = "builder-missing-sections";

const DETAILS_REQUIRED_KEYS = ["basics", "campaign-details", "goals", "media"];

function readMeta(res) {
  const body = res?.data?.item || res?.data?.data || res?.data || {};
  return body?.form && typeof body.form === "object" ? body.form : body;
}

function readBody(res) {
  return res?.data?.data || res?.data || {};
}

function money(value, currency = "USD") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return formatCurrency(amount, currency || "USD");
}

function dateLabel(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
}

function Metric({ label, value, sub }) {
  return (
    <Card className="min-w-0 gap-0 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="hc-kpi-value mt-2 font-semibold text-foreground" title={String(value)}>
        {value}
      </div>
      {sub ? <div className="mt-1 text-xs text-muted-foreground">{sub}</div> : null}
    </Card>
  );
}

function DetailsSaveBar({ locked = false, onSaved }) {
  const guard = useFormEditorGuard();
  const [saving, setSaving] = useState(false);
  const state = guard?.saveState || "idle";

  async function save() {
    setSaving(true);
    guard?.markSaving?.();
    try {
      const result = await guard?.flushAll?.();
      if (result?.ok) {
        guard?.markClean?.();
        onSaved?.();
      } else {
        guard?.markError?.(result?.error || "Could not save.");
      }
    } finally {
      setSaving(false);
    }
  }

  const label = locked
    ? "Read-only — move this form to Draft to edit"
    : saving || state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "All changes saved"
        : state === "error"
          ? (guard?.saveError || "Save failed")
          : "No unsaved changes";

  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
      <span className={`text-sm ${state === "error" ? "text-destructive" : "text-muted-foreground"}`}>
        {label}
      </span>
      <Button type="button" size="sm" onClick={save} disabled={locked || saving || !guard?.isDirty}>
        Save
      </Button>
    </div>
  );
}

function DetailsSection({
  title,
  sectionKey,
  defaultOpen = false,
  openWhen = false,
  required = false,
  statusLabel = "",
  statusVariant = "outline",
  statusClassName = "",
  statusHint = "",
  disabledReason = "",
  hint = null,
  children,
}) {
  const formStatus = useWizardFormStatus();
  const locked = isFormLockedStatus(formStatus);
  const [openValues, setOpenValues] = useState(() => (defaultOpen && !disabledReason ? ["section"] : []));
  const [highlighted, setHighlighted] = useState(false);
  const meta = DETAILS_SECTION_META[sectionKey] || {};

  useEffect(() => {
    if (!openWhen || disabledReason) return undefined;
    setOpenValues(["section"]);
    setHighlighted(true);
    const timer = window.setTimeout(() => setHighlighted(false), 2000);
    return () => window.clearTimeout(timer);
  }, [openWhen, disabledReason]);

  return (
    <Accordion multiple value={openValues} onValueChange={setOpenValues}>
      <AccordionItem
        id={sectionKey ? `details-section-${sectionKey}` : undefined}
        value="section"
        disabled={Boolean(disabledReason)}
        data-highlighted={highlighted || undefined}
        className={`scroll-mt-4 rounded-xl bg-card px-3.5 transition-shadow sm:px-4 ${
          highlighted ? "ring-2 ring-primary/40" : ""
        }`}
      >
        <AccordionTrigger
          disabled={Boolean(disabledReason)}
          title={disabledReason || undefined}
          className="py-3 hover:no-underline disabled:opacity-60"
        >
          <span className="flex min-w-0 flex-1 items-start justify-between gap-3 pr-1">
            <SectionHeader
              icon={meta.Icon}
              title={<span className="underline-offset-2 group-hover/accordion-trigger:underline">{title}</span>}
              description={meta.description}
              statusHint={statusHint}
            />
            <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 pt-1">
              {disabledReason ? (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="size-3.5" aria-hidden="true" />
                  {disabledReason}
                </span>
              ) : (
                <Badge variant={statusVariant} className={statusClassName}>
                  {statusLabel || (required ? "Required" : "Optional")}
                </Badge>
              )}
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent keepMounted>
          {hint ? <div className="mb-3">{hint}</div> : null}
          <div
            inert={locked || undefined}
            aria-disabled={locked || undefined}
            title={locked ? "This form is published. Move it to Draft to edit." : undefined}
            className={`space-y-4 border-t pt-4 ${locked ? "opacity-70" : ""}`}
          >
            {children}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function DraftRequiredState({ title, description, onGoToDetails }) {
  return (
    <Card className="mx-auto max-w-xl">
      <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
        <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <FileText className="size-5" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="text-sm leading-snug text-muted-foreground">{description}</p>
        </div>
        <Button type="button" onClick={onGoToDetails}>
          Go to Form details
        </Button>
      </CardContent>
    </Card>
  );
}

const FormDetailClient = () => {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isCreate = pathname === "/admin/forms/new";
  const routeFormId = isCreate ? "" : String(params?.formId || "");
  const campaignIdParam = searchParams.get("campaignId") || "";
  const formKindParam = searchParams.get("formKind") || "";
  const tabParam = searchParams.get("tab") || "";

  const [meta, setMeta] = useState(null);
  const [simple, setSimple] = useState(null);
  const [review, setReview] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFrameReady, setPreviewFrameReady] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const previewFrameRef = useRef(null);
  const previewFrameReadyRef = useRef(false);
  const pendingPreviewRefreshRef = useRef(false);
  const pendingPreviewRegionsRef = useRef([]);
  const pendingPreviewForceRef = useRef(false);
  const [mobilePane, setMobilePane] = useState("form");
  const [builderFocus, setBuilderFocus] = useState({ section: "", nonce: 0 });
  const [reviewCheck, setReviewCheck] = useState("idle"); // idle | ready | blocked
  const [showStepCounts, setShowStepCounts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createdFormId, setCreatedFormId] = useState("");
  const [moveOpen, setMoveOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const refreshTimerRef = useRef(null);
  const toast = useToast();

  const formId = routeFormId || String(searchParams.get("formId") || "") || createdFormId;
  const basePath = isCreate ? "/admin/forms/new" : `/admin/forms/${routeFormId}`;

  useEffect(() => {
    if (!formId) return;
    let alive = true;
    setLoading(true);
    setError("");

    (async () => {
      try {
        const res = await getAdminFormById(formId);
        if (!alive) return;
        const form = readMeta(res);
        setMeta(form);

        const kind = String(form?.formKind || formKindParam || "").toLowerCase();
        const campaignId = String(form?.campaignId || campaignIdParam || "");

        const [detail, report] = await Promise.all([
          kind === "simple"
            ? getAdminFormSimple(formId).then(readBody).catch(() => null)
            : getAdminFormReview(formId).then(readBody).catch(() => null),
          campaignId
            ? getAdminCampaignReport(campaignId).then((r) => r?.data || null).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!alive) return;
        if (kind === "simple") setSimple(detail);
        else setReview(detail);

        const formRow = Array.isArray(report?.forms)
          ? report.forms.find((row) => String(row?.formId) === String(formId))
          : null;
        setMetrics({ ...(formRow || {}), currency: report?.currency || "" });
      } catch (e) {
        if (alive) setError(e?.message || "Failed to load this form.");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId, formKindParam, campaignIdParam]);

  const rawKind = String(meta?.formKind || formKindParam || "").toLowerCase();
  const formKind = rawKind === "simple" ? "simple" : "complex";
  const isSimple = formKind === "simple";
  const hasDraft = Boolean(formId);
  const lockBuilderTabs = isCreate && !isSimple && !hasDraft;

  const reviewForm = review?.form || {};
  const basics = meta?.basics || {};
  const internal = basics.internal || {};
  const pub = basics.public || {};
  const designationIds = Array.isArray(meta?.designationIds) ? meta.designationIds : [];
  const goals = meta?.goalsDates || reviewForm.goalsDates || {};
  const simpleContent = simple?.content || simple || {};
  const goalSuggestedAmounts = Array.isArray(goals.suggestedAmounts)
    ? goals.suggestedAmounts
    : Array.isArray(reviewForm.goalsDates?.suggestedAmounts)
      ? reviewForm.goalsDates.suggestedAmounts
      : [];
  const hasSuggestedAmount = goalSuggestedAmounts.some((row) => {
    const n = typeof row === "number" ? row : Number(row?.value ?? row?.amount);
    return Number.isFinite(n) && n > 0;
  });
  const allowOneTimeDonations = goals.allowOneTimeDonations !== false;
  const allowRecurringDonations = Boolean(goals.allowRecurringDonations);
  const suggestedAmountError =
    !isSimple && (allowOneTimeDonations || allowRecurringDonations) && !hasSuggestedAmount
      ? "Add at least one suggested amount."
      : "";

  const campaignId = String(meta?.campaignId || campaignIdParam || "");
  const displayName =
    simpleContent.displayName || pub.displayName || reviewForm.basics?.displayName || meta?.name || "Form";

  const sectionsCompleted = meta?.sectionsCompleted || review?.sectionsCompleted || {};
  const keys = SECTION_KEYS[formKind];
  const done = keys.filter((key) => Boolean(sectionsCompleted?.[key])).length;
  const completion = Math.round((done / keys.length) * 100);

  const currencyList = isSimple
    ? (Array.isArray(simpleContent.currency) ? simpleContent.currency : [])
    : (Array.isArray(goals.currency) && goals.currency.length ? goals.currency : meta?.currency || []);
  const currency = currencyList[0] || metrics?.currency || "USD";

  const goalAmount = isSimple ? simpleContent.goalAmount : meta?.goalAmount ?? goals.goalAmount;
  const raised = Number(metrics?.committed || 0);
  const remaining = goalAmount !== null && goalAmount !== undefined ? Number(goalAmount) - raised : null;

  const causes = Array.isArray(reviewForm.causes) ? reviewForm.causes : [];
  const addOns = Array.isArray(reviewForm.addOns) ? reviewForm.addOns : [];

  const currentStep = searchParams.get("step") || "gift";
  const detailsSection = searchParams.get("section") || "";
  const previewStep = currentStep === "details" ? 2 : currentStep === "payment" ? 3 : 1;
  const previewUrl = formId ? `/admin/forms/preview/${previewStep}?formId=${encodeURIComponent(formId)}` : "";

  const formStatus = String(meta?.status || "").trim().toLowerCase();
  const locked = isFormLockedStatus(formStatus);

  const rawErrorsBySection = review?.errorsBySection || {};
  const routedErrorsBySection = routeGoalAmountErrors(rawErrorsBySection);
  const errorsBySection = suggestedAmountError
    ? {
        ...routedErrorsBySection,
        amount: Array.from(
          new Set([...sectionErrorMessages(routedErrorsBySection.amount), suggestedAmountError])
        ),
      }
    : routedErrorsBySection;
  const completedSections = { ...(meta?.sectionsCompleted || {}), ...(review?.sectionsCompleted || {}) };
  const goalErrorsLeft = Array.isArray(errorsBySection.goalsDates)
    ? errorsBySection.goalsDates
    : errorsBySection.goalsDates
      ? [errorsBySection.goalsDates]
      : [];
  const goalStartAt = String(goals.startAt || meta?.startAt || "").trim();
  const goalsDetailsComplete =
    Boolean(completedSections.goalsDates) || (Boolean(goalStartAt) && goalErrorsLeft.length === 0);
  const basicsFieldsOk = Boolean(
    String(internal?.campaignId || "").trim() &&
      String(internal?.shortDescription || "").trim() &&
      String(pub?.displayName || "").trim().length >= 3
  );
  const publicCategoryIds = Array.isArray(pub?.categoryIds) ? pub.categoryIds : [];
  const campaignDetailsOk = Boolean(pub?.campaignType && publicCategoryIds.length >= 1);
  const campaignDetailsErrors = refineCampaignDetailsErrors(errorsBySection.campaignDetails, {
    campaignType: pub?.campaignType,
    categoryIds: publicCategoryIds,
  });
  const detailsSectionStatus = {
    basics: sectionStatusMeta({ required: true, complete: basicsFieldsOk, errors: errorsBySection.basics }),
    "campaign-details": sectionStatusMeta({
      required: true,
      complete: campaignDetailsOk,
      errors: campaignDetailsErrors,
    }),
    goals: sectionStatusMeta({
      required: true,
      complete: goalsDetailsComplete,
      errors: errorsBySection.goalsDates,
    }),
    designations: sectionStatusMeta({
      required: false,
      complete: designationIds.length > 0,
      errors: null,
    }),
    media: sectionStatusMeta({
      required: true,
      complete: Boolean(completedSections.media),
      errors: errorsBySection.media,
    }),
    "public-display": sectionStatusMeta({
      required: false,
      complete: Boolean(completedSections.publicDisplay),
      errors: errorsBySection.publicDisplay,
    }),
    "unavailable-page": sectionStatusMeta({
      required: false,
      complete: Boolean(completedSections.unavailablePage),
      errors: errorsBySection.unavailablePage,
    }),
  };
  const goalPresets = Array.isArray(goals.recurringPresets) ? goals.recurringPresets : [];
  const goalCustomNotes = Array.isArray(goals.customNotes) ? goals.customNotes : [];
  const goalPaymentMethods = Array.isArray(goals.paymentMethods) ? goals.paymentMethods : [];
  const allowRecurring = Boolean(goals.allowRecurringDonations);
  const marketingConsentMode = String(
    meta?.publicDisplay?.marketingConsentMode ??
      reviewForm?.publicDisplay?.marketingConsentMode ??
      "checked"
  )
    .trim()
    .toLowerCase();
  const marketingConsentOn = marketingConsentMode !== "hidden";
  const builderSectionStatuses = {
    amount: sectionStatusMeta({
      required: true,
      complete: Boolean(currencyList.length && Number(goals.minimumDonation) > 0 && !suggestedAmountError),
      errors: errorsBySection.amount,
    }),
    recurring: sectionStatusMeta({
      required: allowRecurring,
      complete: allowRecurring && goalPresets.length > 0,
      errors: null,
    }),
    causes: sectionStatusMeta({
      required: true,
      complete: causes.length > 0,
      errors: errorsBySection.causes,
    }),
    objectives: sectionStatusMeta({
      required: String(pub?.campaignType || "").trim().toLowerCase() === "ramadan",
      complete: Boolean(completedSections.objectives),
      errors: errorsBySection.objectives,
    }),
    addons: sectionStatusMeta({
      required: false,
      complete: addOns.length > 0,
      errors: errorsBySection.addons,
    }),
    marketing: {
      required: false,
      statusLabel: marketingConsentOn ? "On" : "Off",
      statusVariant: "outline",
      statusClassName: marketingConsentOn
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-border bg-muted text-muted-foreground",
      secondaryLabel: marketingConsentOn ? "Complete" : "Optional",
      secondaryVariant: "outline",
      secondaryClassName: marketingConsentOn ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "",
      statusHint: "",
      statusErrors: [],
    },
    details: sectionStatusMeta({ required: false, complete: false, errors: null }),
    notes: sectionStatusMeta({ required: false, complete: goalCustomNotes.length > 0, errors: null }),
    payment: sectionStatusMeta({ required: false, complete: goalPaymentMethods.length > 0, errors: null }),
  };
  const missingBuilderSections = BUILDER_REQUIRED_SECTIONS.filter(({ key }) => {
    const status = builderSectionStatuses[key];
    return status?.required && status?.statusLabel !== "Complete";
  }).map((item) => ({ ...item, message: builderSectionStatuses[item.key]?.statusHint || item.message }));
  const builderRequiredLeft = missingBuilderSections.length;

  const detailRequiredLeft = DETAILS_REQUIRED_KEYS.filter(
    (key) => detailsSectionStatus[key]?.statusLabel !== "Complete"
  ).length;
  const reviewErrorCount = Object.values(errorsBySection).filter((value) =>
    Array.isArray(value) ? value.length > 0 : Boolean(value)
  ).length;
  const lockTabsForDetails = !isSimple && hasDraft && detailRequiredLeft > 0;
  const lockReviewForBuilder = !isSimple && hasDraft && builderRequiredLeft > 0;
  const availableTabs = isCreate ? CREATE_TABS : isSimple ? SIMPLE_TABS : TABS;
  const defaultTab = isCreate ? (isSimple ? "edit" : "details") : "overview";
  const tabItems = availableTabs.map((item) => {
    if (lockBuilderTabs && (item.value === "edit" || item.value === "review")) {
      return { ...item, disabled: true, disabledHint: "Fill in Basics first" };
    }
    if (lockTabsForDetails && (item.value === "edit" || item.value === "review")) {
      return {
        ...item,
        disabled: true,
        disabledHint: `Complete required Form details first (${detailRequiredLeft} left)`,
      };
    }
    if (lockReviewForBuilder && item.value === "review") {
      return {
        ...item,
        disabled: true,
        disabledHint: `Complete required Visual builder sections first (${builderRequiredLeft} left)`,
      };
    }
    if (!isSimple && hasDraft && item.value === "details" && detailRequiredLeft > 0) {
      return { ...item, badge: `${detailRequiredLeft} left` };
    }
    if (!isSimple && hasDraft && item.value === "review" && reviewErrorCount > 0) {
      return { ...item, badge: reviewErrorCount };
    }
    return item;
  });
  const tab = tabItems.some((item) => item.value === tabParam && !item.disabled) ? tabParam : defaultTab;
  useEffect(() => () => window.clearTimeout(refreshTimerRef.current), []);

  useEffect(() => {
    if (!previewLoading) return undefined;
    const timer = window.setTimeout(() => setPreviewLoading(false), 8000);
    return () => window.clearTimeout(timer);
  }, [previewLoading]);

  useEffect(() => {
    previewFrameReadyRef.current = false;
    pendingPreviewRefreshRef.current = false;
    pendingPreviewRegionsRef.current = [];
    pendingPreviewForceRef.current = false;
    setPreviewFrameReady(false);
  }, [previewUrl]);

  useEffect(() => {
    function onPreviewMessage(event) {
      if (event.origin !== window.location.origin) return;
      const frame = previewFrameRef.current;
      if (frame?.contentWindow && event.source !== frame.contentWindow) return;
      const type = event.data?.type;
      if (type === "hc-admin-preview:ready") {
        previewFrameReadyRef.current = true;
        setPreviewFrameReady(true);
        if (pendingPreviewRefreshRef.current) {
          pendingPreviewRefreshRef.current = false;
          const regions = pendingPreviewRegionsRef.current;
          const force = pendingPreviewForceRef.current;
          pendingPreviewRegionsRef.current = [];
          pendingPreviewForceRef.current = false;
          const currentFrame = previewFrameRef.current;
          if (currentFrame?.contentWindow) {
            setPreviewLoading(true);
            currentFrame.contentWindow.postMessage(
              { type: "hc-admin-preview:refresh", regions, force },
              window.location.origin
            );
          }
        }
        return;
      }
      if (type === "hc-admin-preview:region-click") {
        const sectionKey = builderSectionForRegion(event.data?.region);
        if (sectionKey) {
          setMobilePane("form");
          setPreviewExpanded(false);
          setBuilderFocus((prev) => ({ section: sectionKey, nonce: prev.nonce + 1 }));
        }
        return;
      }
      if (type === "hc-admin-preview:updated" || type === "hc-admin-preview:error") {
        setPreviewLoading(false);
      }
    }
    window.addEventListener("message", onPreviewMessage);
    return () => window.removeEventListener("message", onPreviewMessage);
  }, []);

  function refreshPreview(force = false) {
    const frame = previewFrameRef.current;
    const regions = takePreviewRegions();
    if (!force && regions.length === 0) return;
    if (!previewFrameReadyRef.current || !frame?.contentWindow) {
      pendingPreviewRefreshRef.current = true;
      pendingPreviewForceRef.current = pendingPreviewForceRef.current || force;
      pendingPreviewRegionsRef.current = Array.from(new Set([...pendingPreviewRegionsRef.current, ...regions]));
      return;
    }
    setPreviewLoading(true);
    frame.contentWindow.postMessage({ type: "hc-admin-preview:refresh", regions, force }, window.location.origin);
  }

  const BUILDER_STEPS = [
    { key: "gift", label: "Gift" },
    { key: "details", label: "Details" },
    { key: "payment", label: "Payment" },
  ];

  async function loadDetailsState(id) {
    try {
      const res = await getAdminFormById(id);
      setMeta(readMeta(res));
    } catch {
      // Keep the last known state when a background refresh fails.
    }
    if (!isSimple) {
      try {
        const body = await getAdminFormReview(id).then(readBody);
        if (body) setReview(body);
      } catch {
        // Keep the last known review when a background refresh fails.
      }
    }
  }

  function refreshDetailsState(targetId = formId) {
    const id = String(targetId || "").trim();
    if (!id) return;
    window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => loadDetailsState(id), 300);
  }

  // The sections were just saved, so read the newest state before deciding what is missing.
  async function requestReview() {
    window.clearTimeout(refreshTimerRef.current);
    await loadDetailsState(formId);
    setReviewCheck("ready");
  }

  async function moveToDraft() {
    if (!formId) return;
    setMoving(true);
    try {
      await unpublishAdminForm(formId);
      setMeta((prev) => (prev ? { ...prev, status: "draft" } : prev));
      setMoveOpen(false);
      toast.success("Form moved to Draft. You can edit it now.");
      refreshDetailsState(formId);
    } catch (e) {
      toast.error(e?.message || "Could not move this form to Draft.");
    } finally {
      setMoving(false);
    }
  }

  function handleFormCreated(nextFormId) {
    const id = String(nextFormId || "").trim();
    if (!isCreate || !id) return;
    setCreatedFormId(id);
    refreshDetailsState(id);
    if (String(searchParams.get("formId") || "") === id) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("formId", id);
    params.set("tab", tab);
    router.replace(`${basePath}?${params.toString()}`);
  }

  function goBuilderStep(key, section = "") {
    const params = new URLSearchParams(searchParams.toString());
    params.set("step", key);
    params.set("tab", "edit");
    if (section) params.set("section", section);
    else params.delete("section");
    if (formId) params.set("formId", formId);
    if (campaignId) params.set("campaignId", campaignId);
    if (formKindParam) params.set("formKind", formKindParam);
    setBuilderFocus((prev) => ({ section: section || "", nonce: section ? prev.nonce + 1 : 0 }));
    router.push(`${basePath}?${params.toString()}`);
  }

  function openTab(nextTab) {
    if ((lockBuilderTabs || lockTabsForDetails) && (nextTab === "edit" || nextTab === "review")) return;
    if (lockReviewForBuilder && nextTab === "review") return;
    if (nextTab !== "edit") setBuilderFocus({ section: "", nonce: 0 });
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    if (nextTab === "edit") {
      const stepKey = params.get("step");
      if (!BUILDER_STEPS.some((item) => item.key === stepKey)) params.set("step", "gift");
    } else if (nextTab !== "review") {
      params.delete("step");
    }
    if (nextTab !== "details") params.delete("section");
    if (isCreate && formId) params.set("formId", formId);
    router.replace(`${basePath}?${params.toString()}`, { scroll: false });
  }

  useEffect(() => {
    if (tab !== "details" || !detailsSection) return;
    const el = document.getElementById(`details-section-${detailsSection}`);
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [tab, detailsSection, loading]);

  // The review's "Edit" links arrive with ?section=..., which must open the matching builder
  // collapsible too. Preview region clicks set this state directly; URL navigation needs the same.
  useEffect(() => {
    if (tab !== "edit" || !detailsSection) return;
    setBuilderFocus((prev) => ({ section: detailsSection, nonce: prev.nonce + 1 }));
  }, [tab, detailsSection]);

  // The missing list belongs to one click on Review & Publish, so moving to another step hides it.
  // The counts on the step buttons stay until the sections are filled.
  useEffect(() => {
    setReviewCheck("idle");
  }, [tab, currentStep]);

  useEffect(() => {
    if (reviewCheck !== "ready") return undefined;
    if (!lockReviewForBuilder) {
      setReviewCheck("idle");
      openTab("review");
      return undefined;
    }
    setReviewCheck("blocked");
    setShowStepCounts(true);
    window.setTimeout(() => {
      document.getElementById(MISSING_NOTICE_ID)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 50);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewCheck]);

  useEffect(() => {
    if (tab === "edit" && currentStep === "review") openTab("review");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, currentStep]);

  useEffect(() => {
    if (!(tab === "edit" && !isSimple)) return undefined;
    window.dispatchEvent(new Event("admin:sidebar:collapse"));
    return () => window.dispatchEvent(new Event("admin:sidebar:expand"));
  }, [tab, isSimple]);

  if (isCreate && !campaignId) {
    return (
      <main className="min-w-0 space-y-6 p-4 md:p-6">
        <Alert variant="destructive">
          <AlertDescription>
            This form is not linked to a campaign. Go back and choose a campaign.
            <div className="mt-4">
              <Button type="button" variant="outline" onClick={() => router.push("/admin/forms")}>
                Back to Forms
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              campaignId
                ? router.push(`/admin/campaigns/${campaignId}?tab=forms`)
                : router.push("/admin/forms")
            }
            className="gap-2"
          >
            <ChevronLeft />
            Back
          </Button>
          <h1 className="line-clamp-2 break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            {isCreate && !meta ? "Create Form" : displayName}
          </h1>
          {meta?.status ? <StatusPill status={meta.status} /> : null}
          <Badge variant="secondary">{isSimple ? "Simple" : "Complex"}</Badge>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {formId ? `Form ID: ${formId}` : "Not saved yet"}
          {campaignId ? (
            <>
              {" · Campaign: "}
              <Link
                href={`/admin/campaigns/${campaignId}`}
                className="underline-offset-4 hover:underline"
              >
                {campaignId}
              </Link>
            </>
          ) : null}
        </p>
      </div>

      {!isSimple && formStatus === "published" && formId && (tab === "overview" || tab === "details") ? (
        <div className="flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">This form is live.</span>{" "}
            Move it to Draft to edit it. Donors will not see it until you publish again.
          </p>
          <Button
            type="button"
            onClick={() => setMoveOpen(true)}
            className="shrink-0 max-sm:w-full"
          >
            Move to Draft and Edit
          </Button>
        </div>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={openTab} className="w-full">
        <AdminTabBar ariaLabel="Form sections" value={tab} onChange={openTab} items={tabItems} />
        {lockBuilderTabs ? (
          <p className="pt-2 text-xs text-muted-foreground">
            Fill in Basics first. It saves automatically, then you can open Visual builder and Review & Publish.
          </p>
        ) : null}

        {!isCreate ? (
        <TabsContent value="overview" className="space-y-6 pt-2">
          {loading ? (
            <>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <Skeleton key={i} className="h-[100px] rounded-xl" />
                ))}
              </section>
            </>
          ) : (
            <>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Metric
                  label="Goal"
                  value={goalAmount === null || goalAmount === undefined ? "No target set" : money(goalAmount, currency)}
                  sub={goalAmount === null || goalAmount === undefined ? "Form goal is optional" : `${currency}`}
                />
                <Metric label="Committed" value={money(raised, metrics?.currency || currency)} sub="Succeeded incl. recurring plans" />
                <Metric
                  label="Remaining"
                  value={remaining === null ? "—" : money(remaining, metrics?.currency || currency)}
                  sub={remaining === null ? "No target set" : "Goal minus committed"}
                />
                <Metric label="Donations" value={Number(metrics?.donations || 0).toLocaleString()} sub="Paid invoices" />
                <Metric label="Donors" value={Number(metrics?.donors || 0).toLocaleString()} sub="Unique donors" />
                <Metric
                  label="One-time / Recurring"
                  value={`${money(metrics?.oneTimeAmount || 0, metrics?.currency || currency)} / ${money(metrics?.recurringAmount || 0, metrics?.currency || currency)}`}
                  sub="Succeeded amounts"
                />
                <Metric label="Completion" value={`${completion}%`} sub={`${done} of ${keys.length} sections`} />
                <Metric
                  label="Published"
                  value={meta?.publishedAt ? dateLabel(meta.publishedAt) : "Not published"}
                  sub={meta?.updatedAt ? `Updated ${dateLabel(meta.updatedAt)}` : undefined}
                />
              </section>
            </>
          )}
        </TabsContent>
        ) : null}

        <TabsContent
          value="details"
          className={
            isSimple
              ? "pt-2"
              : `-mx-4 space-y-4 border-y border-border bg-muted/60 px-4 py-4 md:-mx-6 md:px-6 ${
                  lockBuilderTabs ? "mt-1" : "-mt-[9px]"
                }`
          }
          keepMounted={isCreate && !formId}
        >
          {isSimple ? (
            <p className="text-sm text-muted-foreground">
              Simple forms are edited in the Visual builder.
            </p>
          ) : (
          <FormEditorGuardProvider>
            <WizardFormStatusProvider value={formStatus}>
            {formId ? (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Changes are saved automatically. You can leave and come back anytime.
              </p>
            ) : null}
            <div className="space-y-3">
              <DetailsSection
                title="Basics"
                sectionKey="basics"
                openWhen={detailsSection === "basics"}
                defaultOpen={isCreate}
                {...detailsSectionStatus.basics}
                hint={
                  isCreate && !formId ? (
                    <Alert>
                      <AlertDescription>
                        Start here. Fill in the fields below. The draft is created automatically as you type.
                      </AlertDescription>
                    </Alert>
                  ) : null
                }
              >
                <WizardStepBasics
                  campaignId={campaignId}
                  initialFormId={formId}
                  hideFooter
                  onExit={() => undefined}
                  onSaved={(nextId) => {
                    if (isCreate && nextId) handleFormCreated(nextId);
                    refreshDetailsState(nextId || formId);
                  }}
                />
              </DetailsSection>

              <DetailsSection
                title="Campaign details"
                sectionKey="campaign-details"
                openWhen={detailsSection === "campaign-details"}
                {...detailsSectionStatus["campaign-details"]}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <BasicsCampaignSection formId={formId} onSaved={() => refreshDetailsState()} />
              </DetailsSection>

              <DetailsSection
                title="Goals & Dates"
                sectionKey="goals"
                openWhen={detailsSection === "goals"}
                {...detailsSectionStatus.goals}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <WizardStepGoalsDates
                  campaignId={campaignId}
                  formId={formId}
                  mode="page"
                  hideFooter
                  backDisabled
                  onExit={() => undefined}
                  onSaved={() => refreshDetailsState()}
                />
              </DetailsSection>

              <DetailsSection
                title="Media"
                sectionKey="media"
                openWhen={detailsSection === "media"}
                {...detailsSectionStatus.media}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <WizardStepMedia
                  campaignId={campaignId}
                  formId={formId}
                  hideFooter
                  onExit={() => undefined}
                  onSaved={() => refreshDetailsState()}
                />
              </DetailsSection>

              <div className="flex items-center gap-3 pt-2">
                <span className="text-sm font-semibold text-foreground">Optional settings</span>
                <span className="shrink-0 text-xs text-muted-foreground">You can publish without these.</span>
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </div>

              <DetailsSection
                title="Designations"
                sectionKey="designations"
                openWhen={detailsSection === "designations"}
                {...detailsSectionStatus.designations}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <WizardStepCauses
                  campaignId={campaignId}
                  formId={formId}
                  mode="page"
                  hideFooter
                  onExit={() => undefined}
                  onSaved={() => refreshDetailsState()}
                />
              </DetailsSection>

              <DetailsSection
                title="Public display"
                sectionKey="public-display"
                openWhen={detailsSection === "public-display"}
                {...detailsSectionStatus["public-display"]}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <WizardStepPublicDisplay
                  campaignId={campaignId}
                  formId={formId}
                  mode="page"
                  hideFooter
                  onExit={() => undefined}
                  onSaved={() => refreshDetailsState()}
                />
              </DetailsSection>

              <DetailsSection
                title="Unavailable page"
                sectionKey="unavailable-page"
                openWhen={detailsSection === "unavailable-page"}
                {...detailsSectionStatus["unavailable-page"]}
                disabledReason={isCreate && !formId ? "Fill in Basics first" : ""}
              >
                <WizardStepUnavailable
                  campaignId={campaignId}
                  formId={formId}
                  hideFooter
                  onExit={() => undefined}
                  onSaved={() => refreshDetailsState()}
                />
              </DetailsSection>
            </div>
            {isCreate && !formId ? null : <DetailsSaveBar locked={locked} onSaved={() => refreshDetailsState()} />}
            </WizardFormStatusProvider>
          </FormEditorGuardProvider>
          )}
        </TabsContent>

        <TabsContent value="edit" className={isSimple ? "-mt-[9px]" : "pt-2"}>
          {tab === "edit" ? (
            <Suspense
              fallback={
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full max-w-md rounded-lg" />
                  <Skeleton className="h-64 w-full rounded-xl" />
                </div>
              }
            >
              {isSimple ? (
                <SimpleFormPageClient embedded formId={formId} campaignId={campaignId} />
              ) : !formId ? (
                <DraftRequiredState
                  title="Fill in Basics first"
                  description="Fill in the Basics section. Then the builder and preview will show here."
                  onGoToDetails={() => openTab("details")}
                />
              ) : (
                <div id="builder-top" className="space-y-4 scroll-mt-4">
                  <nav
                    aria-label="Builder steps"
                    className="flex flex-wrap items-center justify-center gap-2"
                  >
                    {BUILDER_STEPS.map((item, index) => {
                      const stepLeft =
                        showStepCounts
                          ? missingBuilderSections.filter((section) => section.step === item.key).length
                          : 0;
                      return (
                      <Button
                        key={item.key}
                        type="button"
                        size="sm"
                        variant={currentStep === item.key ? "secondary" : "ghost"}
                        aria-current={currentStep === item.key ? "step" : undefined}
                        onClick={() => goBuilderStep(item.key)}
                        className="min-h-11 gap-2 sm:min-h-9"
                      >
                        <span
                          className={`grid size-5 place-items-center rounded-full text-[11px] font-semibold ${
                            currentStep === item.key
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {index + 1}
                        </span>
                        {item.label}
                        {stepLeft > 0 ? (
                          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700">
                            {stepLeft} left
                          </Badge>
                        ) : null}
                      </Button>
                      );
                    })}
                  </nav>

                  {previewExpanded ? null : (
                  <div className="flex gap-2 xl:hidden">
                    <Button
                      type="button"
                      size="sm"
                      variant={mobilePane === "form" ? "secondary" : "outline"}
                      aria-pressed={mobilePane === "form"}
                      onClick={() => setMobilePane("form")}
                      className="min-h-11 flex-1"
                    >
                      Form
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={mobilePane === "preview" ? "secondary" : "outline"}
                      aria-pressed={mobilePane === "preview"}
                      onClick={() => setMobilePane("preview")}
                      className="min-h-11 flex-1"
                    >
                      Preview
                    </Button>
                  </div>
                  )}

                  <div className={`-mx-4 grid grid-cols-1 gap-4 border-y border-border bg-muted/60 px-4 py-4 md:-mx-6 md:px-6 ${previewExpanded ? "" : "xl:grid-cols-2"}`}>
                  <div className={`min-w-0 xl:-my-4 xl:border-r xl:border-border xl:py-4 xl:pr-4 ${previewExpanded ? "hidden" : mobilePane === "preview" ? "hidden xl:block" : ""}`}>
                    <WizardPageClient
                      basePath={basePath}
                      embedded
                      focusSection={builderFocus.section}
                      focusNonce={builderFocus.nonce}
                      sectionStatuses={builderSectionStatuses}
                      onSaved={() => {
                        refreshPreview();
                        refreshDetailsState();
                      }}
                      onRequestReview={requestReview}
                      reviewNotice={
                        reviewCheck === "blocked" ? (
                          <MissingSectionsNotice
                            id={MISSING_NOTICE_ID}
                            items={missingBuilderSections}
                            onFix={(item) => goBuilderStep(item.step, item.key)}
                          />
                        ) : null
                      }
                    />
                  </div>

                  <div className={`min-w-0 ${previewExpanded ? "" : "xl:sticky xl:top-0 xl:h-[calc(100dvh-3rem)]"} ${!previewExpanded && mobilePane === "form" ? "hidden xl:block" : ""}`}>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:underline"
                        aria-label="Open preview in a new tab"
                        title="Open preview in a new tab"
                      >
                        Preview
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                      {!previewFrameReady ? (
                        <span className="text-xs text-muted-foreground">Loading preview…</span>
                      ) : previewLoading ? (
                        <span className="text-xs text-muted-foreground">Updating preview…</span>
                      ) : null}
                      <div className="ml-auto flex items-center gap-2">
                        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={previewDevice === "desktop" ? "default" : "ghost"}
                            aria-pressed={previewDevice === "desktop"}
                            onClick={() => setPreviewDevice("desktop")}
                            className={`gap-1.5 ${previewDevice === "desktop" ? "shadow-sm" : "text-muted-foreground"}`}
                          >
                            <Monitor className="size-4" />
                            <span className="hidden sm:inline">Desktop</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={previewDevice === "mobile" ? "default" : "ghost"}
                            aria-pressed={previewDevice === "mobile"}
                            onClick={() => setPreviewDevice("mobile")}
                            className={`gap-1.5 ${previewDevice === "mobile" ? "shadow-sm" : "text-muted-foreground"}`}
                          >
                            <Smartphone className="size-4" />
                            <span className="hidden sm:inline">Mobile</span>
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewExpanded((value) => !value)}
                          className="min-h-11 gap-1.5 sm:min-h-8"
                          aria-label={previewExpanded ? "Collapse preview" : "Expand preview"}
                          title={previewExpanded ? "Collapse preview" : "Expand preview"}
                        >
                          {previewExpanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                          <span className="hidden sm:inline">{previewExpanded ? "Collapse" : "Expand"}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() => refreshPreview(true)}
                          className="size-11 sm:size-7"
                          aria-label="Refresh preview"
                          title="Refresh preview"
                        >
                          <RefreshCw className="size-4" />
                        </Button>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "relative h-[70vh]",
                        previewExpanded ? "xl:h-[calc(100dvh-15rem)]" : "xl:h-[calc(100%-2.25rem)]",
                        previewDevice === "mobile" ? "mx-auto w-full max-w-[390px]" : ""
                      )}
                    >
                      <iframe
                        ref={previewFrameRef}
                        src={previewUrl}
                        title="Form preview"
                        onLoad={() => setPreviewLoading(false)}
                        className="h-full w-full bg-[#f9f9f9]"
                      />
                    </div>
                  </div>
                </div>
                </div>
              )}
            </Suspense>
          ) : null}
        </TabsContent>

        <TabsContent value="review" className="space-y-6 pt-2">
          {!formId ? (
            <DraftRequiredState
              title="Fill in Basics first"
              description="Fill in the Basics section. Then come back here to review and publish."
              onGoToDetails={() => openTab("details")}
            />
          ) : (
            <FormPublishReview
              formId={formId}
              campaignId={campaignId}
              formKind={formKind}
              status={formStatus}
              active={tab === "review"}
              basePath={basePath}
              localAmountErrors={suggestedAmountError ? [suggestedAmountError] : []}
            />
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={moveOpen}
        title="Move this form to Draft?"
        description="Donors will no longer see it until you publish again. This unlocks the form for editing."
        confirmText="Move to Draft and Edit"
        cancelText="Cancel"
        loading={moving}
        onConfirm={moveToDraft}
        onClose={() => {
          if (!moving) setMoveOpen(false);
        }}
      />
    </main>
  );
};

export default FormDetailClient;
