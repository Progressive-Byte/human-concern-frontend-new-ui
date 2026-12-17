"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  getAdminCampaignReport,
  getAdminFormById,
  getAdminFormReview,
  getAdminFormSimple,
} from "@/services/admin";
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
import { DETAILS_SECTION_META, SectionHeader } from "../components/builder/sectionMeta";
import { humanizeFormError } from "@/utils/formValidationMessages";
import ProgressBar from "@/app/admin/components/ProgressBar";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ChevronLeft, ExternalLink, FileText, Lock, Loader2, Maximize2, Minimize2, Monitor, Smartphone } from "lucide-react";
import { cn } from "cn";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "details", label: "Form details" },
  { value: "edit", label: "Visual builder" },
  { value: "review", label: "Review & Publish" },
];

const CREATE_TABS = TABS.filter((item) => item.value !== "overview");

const SECTION_KEYS = {
  simple: ["basics", "goalsDates", "causes"],
  complex: ["basics", "goalsDates", "causes", "objectives", "addons", "media"],
};

const DETAILS_SECTION_ORDER = [
  "basics",
  "campaign-details",
  "goals",
  "designations",
  "media",
  "public-display",
  "unavailable-page",
];

const DETAILS_SECTION_TITLES = {
  basics: "Basics",
  "campaign-details": "Campaign details",
  goals: "Goals & Dates",
  designations: "Designations",
  media: "Media",
  "public-display": "Public display",
  "unavailable-page": "Unavailable page",
};

const DETAILS_REQUIRED_KEYS = ["basics", "campaign-details", "goals", "designations", "media"];

function sectionStatusMeta({ required, complete, errors }) {
  const list = Array.isArray(errors) ? errors : errors ? [errors] : [];
  if (list.length) {
    return { required, statusLabel: "Needs attention", statusVariant: "destructive", statusClassName: "" };
  }
  if (complete) {
    return {
      required,
      statusLabel: "Complete",
      statusVariant: "secondary",
      statusClassName: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (required) {
    return {
      required,
      statusLabel: "Required",
      statusVariant: "outline",
      statusClassName: "border-amber-300 bg-amber-50 text-amber-700",
    };
  }
  return { required, statusLabel: "Optional", statusVariant: "outline", statusClassName: "" };
}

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

function yesNo(value) {
  return value ? "Yes" : "No";
}

function Fact({ label, value, className = "" }) {
  return (
    <div className={className}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-0.5 break-words text-sm font-medium text-foreground">{value}</div>
    </div>
  );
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

function Flag({ label, on }) {
  return <Badge variant={on ? "secondary" : "outline"}>{label}: {on ? "On" : "Off"}</Badge>;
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
  disabledReason = "",
  hint = null,
  nextLabel = "",
  onNext = null,
  nextDisabled = false,
  nextHint = "",
  children,
}) {
  const formStatus = useWizardFormStatus();
  const guard = useFormEditorGuard();
  const locked = isFormLockedStatus(formStatus);
  const [openValues, setOpenValues] = useState(() => (defaultOpen && !disabledReason ? ["section"] : []));
  const [highlighted, setHighlighted] = useState(false);
  const [savingNext, setSavingNext] = useState(false);
  const meta = DETAILS_SECTION_META[sectionKey] || {};

  useEffect(() => {
    if (!openWhen || disabledReason) return undefined;
    setOpenValues(["section"]);
    setHighlighted(true);
    const timer = window.setTimeout(() => setHighlighted(false), 2000);
    return () => window.clearTimeout(timer);
  }, [openWhen, disabledReason]);

  async function handleNext() {
    if (!onNext || nextDisabled || savingNext) return;
    setSavingNext(true);
    try {
      if (!locked && guard) {
        guard.markSaving?.();
        const result = await guard.flushAll?.();
        if (result && result.ok === false) {
          guard.markError?.(result.error || "We couldn’t save your changes. Please try again.");
          return;
        }
        guard.markClean?.();
      }
      onNext();
    } finally {
      setSavingNext(false);
    }
  }

  const nextText = locked && nextLabel ? nextLabel.replace(/^Save & /, "") : nextLabel;

  return (
    <Accordion multiple value={openValues} onValueChange={setOpenValues}>
      <AccordionItem
        id={sectionKey ? `details-section-${sectionKey}` : undefined}
        value="section"
        disabled={Boolean(disabledReason)}
        data-highlighted={highlighted || undefined}
        className={`scroll-mt-4 rounded-xl border px-3.5 transition-shadow sm:px-4 ${
          highlighted ? "border-primary ring-2 ring-primary/40" : ""
        }`}
      >
        <AccordionTrigger
          disabled={Boolean(disabledReason)}
          title={disabledReason || undefined}
          className="py-3 hover:decoration-transparent disabled:opacity-60"
        >
          <span className="flex min-w-0 flex-1 items-start justify-between gap-3 pr-1">
            <SectionHeader icon={meta.Icon} title={title} description={meta.description} />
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
          {onNext ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <span className="text-xs text-muted-foreground">{nextDisabled ? nextHint : ""}</span>
              <Button
                type="button"
                size="sm"
                onClick={handleNext}
                disabled={nextDisabled || savingNext}
                className="gap-1.5"
              >
                {savingNext ? <Loader2 className="animate-spin" /> : null}
                {nextText}
              </Button>
            </div>
          ) : null}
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createdFormId, setCreatedFormId] = useState("");
  const refreshTimerRef = useRef(null);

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
  const goals = meta?.goalsDates || reviewForm.goalsDates || {};
  const publicDisplay = reviewForm.publicDisplay || meta?.publicDisplay || {};
  const media = meta?.media || {};
  const unavailable = meta?.unavailablePage || reviewForm.unavailablePage || {};
  const simpleContent = simple?.content || simple || {};

  const campaignId = String(meta?.campaignId || campaignIdParam || "");
  const displayName =
    simpleContent.displayName || pub.displayName || reviewForm.basics?.displayName || meta?.name || "Form";
  const description = simpleContent.description || pub.description || reviewForm.basics?.description || "";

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

  const oneTimePresets = Array.isArray(simpleContent.presets) ? simpleContent.presets : [];
  const monthlyPresets = Array.isArray(simpleContent.monthlyPresets) ? simpleContent.monthlyPresets : [];
  const customNotes = Array.isArray(simpleContent.customNotes) ? simpleContent.customNotes : [];

  const currentStep = searchParams.get("step") || "gift";
  const detailsSection = searchParams.get("section") || "";
  const previewStep = currentStep === "details" ? 2 : currentStep === "payment" ? 3 : 1;
  const previewUrl = formId ? `/admin/forms/preview/${previewStep}?formId=${encodeURIComponent(formId)}` : "";

  const formStatus = String(meta?.status || "").trim().toLowerCase();
  const locked = isFormLockedStatus(formStatus);

  const errorsBySection = review?.errorsBySection || {};
  const completedSections = { ...(meta?.sectionsCompleted || {}), ...(review?.sectionsCompleted || {}) };
  const basicsFieldsOk = Boolean(
    String(internal?.campaignId || "").trim() &&
      String(internal?.shortDescription || "").trim() &&
      String(pub?.displayName || "").trim().length >= 3
  );
  const publicCategoryIds = Array.isArray(pub?.categoryIds) ? pub.categoryIds : [];
  const campaignDetailsOk = Boolean(pub?.campaignType && publicCategoryIds.length >= 1);
  const detailsSectionStatus = {
    basics: sectionStatusMeta({ required: true, complete: basicsFieldsOk, errors: errorsBySection.basics }),
    "campaign-details": sectionStatusMeta({
      required: true,
      complete: campaignDetailsOk,
      errors: errorsBySection.campaignDetails,
    }),
    goals: sectionStatusMeta({
      required: true,
      complete: Boolean(completedSections.goalsDates),
      errors: errorsBySection.goalsDates,
    }),
    designations: sectionStatusMeta({
      required: true,
      complete: Boolean(completedSections.causes),
      errors: errorsBySection.causes,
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
  const detailCompleteCount = DETAILS_SECTION_ORDER.filter(
    (key) => detailsSectionStatus[key]?.statusLabel === "Complete"
  ).length;
  const detailRequiredLeft = DETAILS_REQUIRED_KEYS.filter(
    (key) => detailsSectionStatus[key]?.statusLabel !== "Complete"
  ).length;
  const detailProgress = Math.round((detailCompleteCount / DETAILS_SECTION_ORDER.length) * 100);
  const reviewErrorCount = Object.values(errorsBySection).filter((value) =>
    Array.isArray(value) ? value.length > 0 : Boolean(value)
  ).length;
  const availableTabs = isCreate ? CREATE_TABS : TABS;
  const defaultTab = isCreate ? (isSimple ? "edit" : "details") : "overview";
  const tabItems = availableTabs.map((item) => {
    if (lockBuilderTabs && (item.value === "edit" || item.value === "review")) {
      return { ...item, disabled: true, disabledHint: "Fill Basics first to unlock" };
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
  const amountErrors = Array.isArray(errorsBySection.amount)
    ? errorsBySection.amount
    : errorsBySection.amount
      ? [errorsBySection.amount]
      : [];
  const goalsAmountHint = amountErrors.length ? (
    <Alert>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>
          Minimum donation needs attention in the Visual builder:{" "}
          {amountErrors.map((message) => humanizeFormError(String(message))).join(" ")}
        </span>
        <Button type="button" size="sm" variant="outline" onClick={() => goBuilderStep("gift")}>
          Open Gift step
        </Button>
      </AlertDescription>
    </Alert>
  ) : null;

  function detailsNextProps(key) {
    const index = DETAILS_SECTION_ORDER.indexOf(key);
    const nextKey = index >= 0 && index < DETAILS_SECTION_ORDER.length - 1 ? DETAILS_SECTION_ORDER[index + 1] : "";
    if (!nextKey) {
      return { nextLabel: "Save & next: Review & Publish", onNext: () => openTab("review") };
    }
    return {
      nextLabel: `Save & next: ${DETAILS_SECTION_TITLES[nextKey]}`,
      onNext: () => openDetailsSection(nextKey),
    };
  }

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

  function refreshDetailsState(targetId = formId) {
    const id = String(targetId || "").trim();
    if (!id) return;
    window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(async () => {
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
    }, 300);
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

  function goBuilderStep(key) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("step", key);
    params.set("tab", "edit");
    params.delete("section");
    if (formId) params.set("formId", formId);
    if (campaignId) params.set("campaignId", campaignId);
    if (formKindParam) params.set("formKind", formKindParam);
    router.push(`${basePath}?${params.toString()}`);
  }

  function openTab(nextTab) {
    if (lockBuilderTabs && (nextTab === "edit" || nextTab === "review")) return;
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
    router.replace(`${basePath}?${params.toString()}`);
  }

  function openDetailsSection(nextKey) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "details");
    if (nextKey) params.set("section", nextKey);
    else params.delete("section");
    if (isCreate && formId) params.set("formId", formId);
    router.replace(`${basePath}?${params.toString()}`);
  }

  useEffect(() => {
    if (tab !== "details" || !detailsSection) return;
    const el = document.getElementById(`details-section-${detailsSection}`);
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [tab, detailsSection, loading]);

  useEffect(() => {
    if (tab !== "edit" || !detailsSection) return;
    const el = document.getElementById(`builder-section-${detailsSection}`);
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [tab, detailsSection, currentStep, loading]);

  // The review's "Edit" links arrive with ?section=..., which must open the matching builder
  // collapsible too. Preview region clicks set this state directly; URL navigation needs the same.
  useEffect(() => {
    if (tab !== "edit" || !detailsSection) return;
    setBuilderFocus((prev) => ({ section: detailsSection, nonce: prev.nonce + 1 }));
  }, [tab, detailsSection]);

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
          <h1 className="line-clamp-2 break-words text-2xl font-semibold leading-tight text-foreground">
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

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs value={tab} onValueChange={openTab} className="w-full">
        <AdminTabBar ariaLabel="Form sections" value={tab} onChange={openTab} items={tabItems} />
        {lockBuilderTabs ? (
          <p className="pt-2 text-xs text-muted-foreground">
            Visual builder and Review & Publish unlock after Basics creates the draft.
          </p>
        ) : null}

        {!isCreate ? (
        <TabsContent value="overview" className="space-y-6 pt-2">
          {loading ? (
            <>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-[100px] rounded-xl" />
                ))}
              </section>
              <Skeleton className="h-48 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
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

              <div className="rounded-lg border px-4 py-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Sections completed</span>
                  <span className="font-medium text-foreground">{done} of {keys.length}</span>
                </div>
                <ProgressBar value={completion} className="mt-2" />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Basics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Fact label="Display name" value={displayName} />
                    <Fact label="Campaign type" value={pub.campaignType || reviewForm.basics?.campaignType || "—"} />
                    <Fact label="Slug" value={meta?.slug || "—"} />
                    <Fact label="Featured" value={yesNo(pub.featured)} />
                    <Fact label="Listed" value={yesNo(pub.listed !== false)} />
                    <Fact label="Categories" value={Number((pub.categoryIds || []).length)} />
                    <Fact label="Fund cause" value={internal.fundCause || "—"} />
                    <Fact label="Fund code" value={internal.fundCode || "—"} />
                    <Fact label="Designation" value={internal.designation || "—"} />
                    <Fact label="Beneficiary ID" value={internal.beneficiaryId || "—"} />
                    <Fact label="Location / form used" value={internal.locationId || "—"} />
                    <Fact label="Designations selected" value={Number((meta?.designationIds || []).length)} />
                  </div>
                  {description ? (
                    <div className="border-t pt-4">
                      <div className="text-xs font-medium text-muted-foreground">Description</div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{description}</p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Goals &amp; dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Fact label="Goal" value={goalAmount === null || goalAmount === undefined ? "—" : money(goalAmount, currency)} />
                    <Fact label="Currencies" value={currencyList.length ? currencyList.join(", ") : "—"} />
                    <Fact label="Start" value={dateLabel(goals.startAt || meta?.startAt)} />
                    <Fact label="End" value={goals.endAt || meta?.endAt ? dateLabel(goals.endAt || meta?.endAt) : "Ongoing"} />
                    <Fact label="Minimum donation" value={goals.minimumDonation ?? "—"} />
                    <Fact label="Maximum donation" value={goals.maximumDonation ?? "—"} />
                    <Fact label="Suggested amounts" value={Number((goals.suggestedAmounts || []).length)} />
                    <Fact label="Recurring presets" value={Number((goals.recurringPresets || []).length)} />
                    <Fact label="Custom fields" value={Number((goals.customNotes || []).length)} />
                    <Fact label="Payment methods" value={Number((goals.paymentMethods || []).length)} />
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Flag label="One-time" on={goals.allowOneTimeDonations !== false} />
                    <Flag label="Recurring" on={Boolean(goals.allowRecurringDonations)} />
                    <Flag label="Recurring split" on={goals.allowRecurringSplit !== false} />
                    <Flag label="Flexible schedule" on={goals.allowFlexibleRecurringSchedule !== false} />
                    <Flag label="Custom schedule" on={goals.allowCustomRecurringSchedule !== false} />
                    <Flag label="Tipping" on={Boolean(goals.enableTipping)} />
                    <Flag label="Anonymous" on={Boolean(goals.allowAnonymousDonations)} />
                    <Flag label="Global note" on={Boolean(goals.showGlobalNote)} />
                  </div>
                </CardContent>
              </Card>

              {isSimple ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Amounts &amp; fees</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <Fact label="One-time amounts" value={oneTimePresets.length} />
                      <Fact label="Monthly amounts" value={monthlyPresets.length} />
                      <Fact label="Default one-time" value={simpleContent.defaultAmount ?? "—"} />
                      <Fact label="Default monthly" value={simpleContent.defaultMonthlyAmount ?? "—"} />
                      <Fact label="Fee default %" value={simpleContent.feePercent ?? "—"} />
                      <Fact label="Fee minimum %" value={simpleContent.feeMinPercent ?? "—"} />
                      <Fact label="Fee maximum %" value={simpleContent.feeMaxPercent ?? "—"} />
                      <Fact label="Monthly donations" value={yesNo(simpleContent.allowRecurringDonations)} />
                      <Fact label="Purposes selected" value={Number((simpleContent.causeIds || []).length)} />
                      <Fact label="Add-ons enabled" value={yesNo(simpleContent.addonsEnabled)} />
                      <Fact label="Add-ons selected" value={Number((simpleContent.addOnIds || []).length)} />
                      <Fact label="Custom fields" value={customNotes.length} />
                      <Fact label="Draft saved" value={yesNo(simple?.hasDraft)} />
                      <Fact label="Marketing opt-in" value={simpleContent.marketingConsentMode || "checked"} />
                    </div>

                    {oneTimePresets.length ? (
                      <div className="border-t pt-4">
                        <div className="text-xs font-medium text-muted-foreground">One-time amounts</div>
                        <div className="mt-2 space-y-1.5">
                          {oneTimePresets.map((preset, index) => (
                            <div key={preset?.id || index} className="flex flex-wrap items-baseline gap-2 text-sm">
                              <span className="font-medium">{money(preset?.amount, currency)}</span>
                              {String(preset?.amount) === String(simpleContent.defaultAmount) ? (
                                <Badge variant="secondary">Default</Badge>
                              ) : null}
                              {preset?.description ? (
                                <span className="text-muted-foreground">{preset.description}</span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {monthlyPresets.length ? (
                      <div className="border-t pt-4">
                        <div className="text-xs font-medium text-muted-foreground">Monthly amounts</div>
                        <div className="mt-2 space-y-1.5">
                          {monthlyPresets.map((preset, index) => (
                            <div key={preset?.id || index} className="flex flex-wrap items-baseline gap-2 text-sm">
                              <span className="font-medium">{money(preset?.amount, currency)}</span>
                              {String(preset?.amount) === String(simpleContent.defaultMonthlyAmount) ? (
                                <Badge variant="secondary">Default</Badge>
                              ) : null}
                              {preset?.description ? (
                                <span className="text-muted-foreground">{preset.description}</span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Causes, objectives &amp; add-ons</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="text-xs font-medium text-muted-foreground">Causes ({causes.length})</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {causes.length ? (
                          causes.map((cause) => (
                            <Badge key={cause.id} variant="outline">
                              {cause.iconEmoji ? `${cause.iconEmoji} ` : ""}
                              {cause.name}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">None selected</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-muted-foreground">Add-ons ({addOns.length})</div>
                      <div className="mt-2 space-y-1.5">
                        {addOns.length ? (
                          addOns.map((addOn) => (
                            <div key={addOn.id} className="flex flex-wrap items-baseline gap-2 text-sm">
                              <span className="font-medium">
                                {addOn.iconEmoji ? `${addOn.iconEmoji} ` : ""}
                                {addOn.addonName}
                              </span>
                              <span className="text-muted-foreground">
                                {addOn.amountFieldLabel || "Amount"}: {money(addOn.amount, currency)}
                              </span>
                            </div>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">None selected</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Media &amp; public display</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Fact label="Thumbnail" value={media.thumbnailImage?.path ? "Uploaded" : "Not set"} />
                    <Fact label="Slider images" value={Number((media.sliderImages || []).length)} />
                    <Fact label="Video URL" value={media.videoUrl || "—"} />
                    <Fact label="Donate button label" value={publicDisplay.donateButtonLabel || "Support"} />
                  </div>
                  <div className="flex flex-wrap gap-2 border-t pt-4">
                    <Flag label="Progress bar" on={publicDisplay.showProgressBar !== false} />
                    <Flag label="Start/end dates" on={publicDisplay.showStartEndDates !== false} />
                    <Flag label="Amount raised" on={publicDisplay.showAmountRaised !== false} />
                    <Flag label="Target amount" on={publicDisplay.showTargetAmount !== false} />
                    <Flag label="Donor count" on={publicDisplay.showDonorCount !== false} />
                    <Badge variant="outline">
                      Marketing opt-in: {publicDisplay.marketingConsentMode || simpleContent.marketingConsentMode || "checked"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {unavailable?.title || unavailable?.description || unavailable?.primaryButton?.label || unavailable?.secondaryButton?.label ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Unavailable page</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Fact label="Title" value={unavailable?.title || "—"} className="sm:col-span-2" />
                    <Fact label="Description" value={unavailable?.description || "—"} className="sm:col-span-2" />
                    <Fact label="Primary button" value={unavailable?.primaryButton?.label || "—"} />
                    <Fact label="Primary URL" value={unavailable?.primaryButton?.url || "—"} />
                    <Fact label="Secondary button" value={unavailable?.secondaryButton?.label || "—"} />
                    <Fact label="Secondary URL" value={unavailable?.secondaryButton?.url || "—"} />
                  </CardContent>
                </Card>
              ) : null}
            </>
          )}
        </TabsContent>
        ) : null}

        <TabsContent value="details" className="space-y-6 pt-2" keepMounted={isCreate && !formId}>
          {isSimple ? (
            <p className="text-sm text-muted-foreground">
              Simple forms are edited in the Visual builder.
            </p>
          ) : (
          <FormEditorGuardProvider>
            <WizardFormStatusProvider value={formStatus}>
            <Card>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">Setup progress</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {!formId
                        ? "Start with Basics. Fill in the fields to create the draft. The other sections and tabs unlock after that."
                        : detailRequiredLeft === 0
                          ? `${isCreate ? "Draft saved. " : ""}All required Form details are complete. Use Review & Publish to check anything else.`
                          : `${isCreate ? "Draft saved. " : ""}${detailRequiredLeft} required section${detailRequiredLeft === 1 ? "" : "s"} left to complete.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {detailCompleteCount} of {DETAILS_SECTION_ORDER.length} complete
                    </Badge>
                    {formId && detailRequiredLeft === 0 ? (
                      <Button type="button" size="sm" onClick={() => openTab("review")}>
                        Open Review & Publish
                      </Button>
                    ) : null}
                  </div>
                </div>
                <Progress value={detailProgress} className="mt-1 h-1" />
              </CardContent>
            </Card>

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
                {...detailsNextProps("basics")}
                nextDisabled={isCreate && !formId}
                nextHint={isCreate && !formId ? "Start typing in Basics to create the draft first." : ""}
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
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                {...detailsNextProps("campaign-details")}
              >
                <BasicsCampaignSection formId={formId} onSaved={() => refreshDetailsState()} />
              </DetailsSection>

              <DetailsSection
                title="Goals & Dates"
                sectionKey="goals"
                openWhen={detailsSection === "goals"}
                {...detailsSectionStatus.goals}
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                hint={goalsAmountHint}
                {...detailsNextProps("goals")}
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
                title="Designations"
                sectionKey="designations"
                openWhen={detailsSection === "designations"}
                {...detailsSectionStatus.designations}
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                {...detailsNextProps("designations")}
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
                title="Media"
                sectionKey="media"
                openWhen={detailsSection === "media"}
                {...detailsSectionStatus.media}
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                {...detailsNextProps("media")}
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
                title="Public display"
                sectionKey="public-display"
                openWhen={detailsSection === "public-display"}
                {...detailsSectionStatus["public-display"]}
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                {...detailsNextProps("public-display")}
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
                disabledReason={isCreate && !formId ? "Fill Basics first" : ""}
                {...detailsNextProps("unavailable-page")}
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

        <TabsContent value="edit" className="pt-2">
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
                <SimpleFormPageClient />
              ) : !formId ? (
                <DraftRequiredState
                  title="Save Basics first"
                  description="Fill in the Basics section. Then the builder and live preview will show here."
                  onGoToDetails={() => openTab("details")}
                />
              ) : (
                <div className="space-y-4">
                  <nav
                    aria-label="Builder steps"
                    className="flex flex-wrap items-center justify-center gap-2"
                  >
                    {BUILDER_STEPS.map((item, index) => (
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
                      </Button>
                    ))}
                  </nav>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      This is what donors see step by step. Amount, recurring, cause, consent and payment settings are shared with Form details.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      onClick={() => openTab("details")}
                      className="h-auto p-0 text-xs"
                    >
                      Open Form details
                    </Button>
                  </div>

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

                  <div className={`grid grid-cols-1 gap-4 ${previewExpanded ? "" : "xl:grid-cols-2"}`}>
                  <div className={`min-w-0 ${previewExpanded ? "hidden" : mobilePane === "preview" ? "hidden xl:block" : ""}`}>
                    <WizardPageClient
                      basePath={basePath}
                      embedded
                      focusSection={builderFocus.section}
                      focusNonce={builderFocus.nonce}
                      onSaved={() => refreshPreview()}
                      onRequestReview={() => openTab("review")}
                    />
                  </div>

                  <div className={`min-w-0 ${previewExpanded ? "" : "xl:sticky xl:top-0 xl:h-[calc(100dvh-3rem)]"} ${!previewExpanded && mobilePane === "form" ? "hidden xl:block" : ""}`}>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">Live preview</span>
                      {!previewFrameReady ? (
                        <span className="text-xs text-muted-foreground">Loading preview…</span>
                      ) : previewLoading ? (
                        <span className="text-xs text-muted-foreground">Updating preview…</span>
                      ) : null}
                      <div className="ml-auto flex items-center gap-2">
                        {previewExpanded ? (
                          <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
                            <Button
                              type="button"
                              size="sm"
                              variant={previewDevice === "desktop" ? "secondary" : "ghost"}
                              aria-pressed={previewDevice === "desktop"}
                              onClick={() => setPreviewDevice("desktop")}
                              className="gap-1.5"
                            >
                              <Monitor className="size-4" />
                              <span className="hidden sm:inline">Desktop</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={previewDevice === "mobile" ? "secondary" : "ghost"}
                              aria-pressed={previewDevice === "mobile"}
                              onClick={() => setPreviewDevice("mobile")}
                              className="gap-1.5"
                            >
                              <Smartphone className="size-4" />
                              <span className="hidden sm:inline">Mobile</span>
                            </Button>
                          </div>
                        ) : null}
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
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "min-h-11 gap-1.5 sm:min-h-8")}
                          aria-label="Open preview in a new tab"
                          title="Open preview in a new tab"
                        >
                          <ExternalLink className="size-4" />
                          <span className="hidden sm:inline">New tab</span>
                        </a>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => refreshPreview(true)}
                          className="min-h-11 sm:min-h-8"
                        >
                          Refresh
                        </Button>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "relative h-[70vh]",
                        previewExpanded ? "xl:h-[calc(100dvh-15rem)]" : "xl:h-[calc(100%-2.25rem)]",
                        previewExpanded && previewDevice === "mobile" ? "mx-auto w-full max-w-[390px]" : ""
                      )}
                    >
                      <iframe
                        ref={previewFrameRef}
                        src={previewUrl}
                        title="Form preview"
                        onLoad={() => setPreviewLoading(false)}
                        className="h-full w-full rounded-xl border bg-background"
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
              title="Save Basics first"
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
            />
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default FormDetailClient;
