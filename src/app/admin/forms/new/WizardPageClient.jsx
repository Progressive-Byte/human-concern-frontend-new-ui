"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import FormWizardShell from "../components/FormWizardShell";
import FormEditorGuardProvider, { useFormEditorGuard } from "../components/FormEditorGuardProvider";
import WizardStepBasics from "../components/WizardStepBasics";
import WizardStepGoalsDates from "../components/WizardStepGoalsDates";
import WizardStepCauses from "../components/WizardStepCauses";
import WizardStepObjectives from "../components/WizardStepObjectives";
import WizardStepAddons from "../components/WizardStepAddons";
import WizardStepMedia from "../components/WizardStepMedia";
import WizardStepUnavailable from "../components/WizardStepUnavailable";
import WizardStepPublicDisplay from "../components/WizardStepPublicDisplay";
import WizardStepReview from "../components/WizardStepReview";
import WizardStepPlaceholder from "../components/WizardStepPlaceholder";
import WizardFooterNav from "../components/WizardFooterNav";
import { isFormLockedStatus, useWizardFormStatus } from "../components/WizardFormStatus";
import { getAdminCategories, getAdminFormBasics, getAdminFormById, unpublishAdminForm } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { BUILDER_SECTION_META, SectionHeader } from "../components/builder/sectionMeta";

function BuilderSection({
  title,
  sectionKey,
  defaultOpen = false,
  openSignal = 0,
  highlighted = false,
  status = null,
  children,
}) {
  const formStatus = useWizardFormStatus();
  const locked = isFormLockedStatus(formStatus);
  const [openValues, setOpenValues] = useState(() => (defaultOpen ? ["section"] : []));
  const meta = BUILDER_SECTION_META[sectionKey] || {};

  useEffect(() => {
    if (!openSignal) return;
    setOpenValues(["section"]);
  }, [openSignal]);

  return (
    <Accordion multiple value={openValues} onValueChange={setOpenValues}>
      <AccordionItem
        id={sectionKey ? `builder-section-${sectionKey}` : undefined}
        value="section"
        data-highlighted={highlighted || undefined}
        className={`scroll-mt-4 rounded-xl bg-card px-3.5 transition-shadow sm:px-4 ${
          highlighted ? "ring-2 ring-primary/40" : ""
        }`}
      >
        <AccordionTrigger className="py-3 hover:no-underline">
          <span className="flex min-w-0 flex-1 items-start justify-between gap-3 pr-1">
            <SectionHeader
              icon={meta.Icon}
              title={<span className="underline-offset-2 group-hover/accordion-trigger:underline">{title}</span>}
              description={meta.description}
              statusHint={status?.statusHint || ""}
            />
            <span className="flex shrink-0 items-center gap-1.5">
              {status?.statusLabel ? (
                <Badge variant={status.statusVariant} className={status.statusClassName}>
                  {status.statusLabel}
                </Badge>
              ) : null}
              {status?.secondaryLabel ? (
                <Badge variant={status.secondaryVariant} className={status.secondaryClassName}>
                  {status.secondaryLabel}
                </Badge>
              ) : null}
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent keepMounted>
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

const BUILDER_STEPS = ["gift", "details", "payment"];

function isActiveCategory(cat) {
  const status = String(cat?.status || "").trim().toLowerCase();
  if (!status) return true;
  return status === "active";
}

const WizardContent = ({
  basePath = "/admin/forms/new",
  onSaved,
  onRequestReview,
  embedded = false,
  focusSection = "",
  focusNonce = 0,
  sectionStatuses = null,
  reviewNotice = null,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const guard = useFormEditorGuard();
  const lastSaveState = useRef("");
  const metaRefreshTimerRef = useRef(null);
  const [savingAll, setSavingAll] = useState(false);
  const [highlightSection, setHighlightSection] = useState("");
  const [sectionFocus, setSectionFocus] = useState({ section: focusSection || "", nonce: focusNonce || 0 });

  useEffect(() => {
    setSectionFocus({ section: focusSection || "", nonce: focusNonce || 0 });
  }, [focusSection, focusNonce]);

  useEffect(() => {
    if (!sectionFocus.section) return undefined;
    const sectionKey = sectionFocus.section;
    setHighlightSection(sectionKey);

    let cancelled = false;
    let scrollTimer = 0;
    let attempts = 0;

    // Wait for the section to open and settle before scrolling, then scroll
    // instantly so a later layout change cannot cancel it.
    const scrollToSection = () => {
      if (cancelled) return;
      const el = document.getElementById(`builder-section-${sectionKey}`);
      if (el) {
        el.scrollIntoView({ block: "start" });
        return;
      }
      if (attempts < 50) {
        attempts += 1;
        scrollTimer = window.setTimeout(scrollToSection, 100);
      }
    };

    scrollTimer = window.setTimeout(scrollToSection, 300);
    const highlightTimer = window.setTimeout(() => setHighlightSection(""), 2000);

    return () => {
      cancelled = true;
      window.clearTimeout(scrollTimer);
      window.clearTimeout(highlightTimer);
    };
  }, [sectionFocus.section, sectionFocus.nonce]);

  async function flushAll() {
    setSavingAll(true);
    try {
      return await guard?.flushAll?.();
    } finally {
      setSavingAll(false);
    }
  }

  async function nextFrom(nextStep) {
    const result = await flushAll();
    if (result && result.ok === false) return;
    if (nextStep) navigateToStep(nextStep, initialFormId);
    else exitToForms();
  }

  async function nextToReview() {
    const result = await flushAll();
    if (result && result.ok === false) return;
    if (!onRequestReview) {
      exitToForms();
      return;
    }
    setSavingAll(true);
    try {
      await onRequestReview();
    } finally {
      setSavingAll(false);
    }
  }

  useEffect(() => {
    if (guard?.saveState === "saved" && lastSaveState.current !== "saved") {
      onSaved?.();
    }
    lastSaveState.current = guard?.saveState || "";
  }, [guard?.saveState, onSaved]);

  const step = searchParams.get("step") || "basics";
  const lastStepRef = useRef(step);

  useEffect(() => {
    if (lastStepRef.current === step) return;
    lastStepRef.current = step;
    setSectionFocus({ section: "", nonce: 0 });
  }, [step]);
  const campaignId = searchParams.get("campaignId") || "";
  const initialFormId = searchParams.get("formId") || "";

  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [basicsCategoryIds, setBasicsCategoryIds] = useState([]);
  const [sectionsCompleted, setSectionsCompleted] = useState({});
  const [formStatus, setFormStatus] = useState("");
  const toast = useToast();

  async function moveToDraft() {
    if (!initialFormId) return;
    try {
      await unpublishAdminForm(initialFormId);
      setFormStatus("draft");
      toast.success("Form moved to Draft. You can edit it now.");
      window.setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      toast.error(e?.message || "Could not move this form to Draft.");
    }
  }

  function goToStep(nextStep, nextFormId = initialFormId) {
    const s = String(nextStep || "").trim();
    if (!s) return;
    const params = new URLSearchParams();
    params.set("step", s);
    params.set("campaignId", campaignId);
    const fid = String(nextFormId || "").trim();
    if (fid) params.set("formId", fid);
    const kind = searchParams.get("formKind");
    if (kind) params.set("formKind", kind);
    const currentTab = searchParams.get("tab");
    if (currentTab) params.set("tab", currentTab);
    else if (basePath !== "/admin/forms/new") params.set("tab", "edit");
    router.push(`${basePath}?${params.toString()}`);
  }

  // Editor navigation always respects the unsaved-changes guard; `goToStep` stays raw for the
  // internal step-normalisation redirect below.
  function navigateToStep(nextStep, nextFormId = initialFormId) {
    guard?.confirmNavigation(() => goToStep(nextStep, nextFormId));
  }

  function exitToForms() {
    guard?.confirmNavigation(() => router.push(`/admin/forms?campaignId=${encodeURIComponent(campaignId)}`));
  }

  async function refreshFormMeta(nextFormId = initialFormId) {
    const fid = String(nextFormId || "").trim();
    if (!fid) return;

    try {
      const [formRes, basicsRes] = await Promise.all([getAdminFormById(fid), getAdminFormBasics(fid)]);
      const form = formRes?.data?.item || formRes?.data?.data || formRes?.data || {};
      const basics = basicsRes?.data?.data || basicsRes?.data?.item || basicsRes?.data?.basics || basicsRes?.data || {};
      const pub = basics?.public || {};

      setSectionsCompleted(form?.sectionsCompleted || form?.data?.sectionsCompleted || {});
      setFormStatus(String(form?.status || "").trim().toLowerCase());
      setBasicsCategoryIds(
        Array.isArray(pub?.categoryIds) ? pub.categoryIds.map((x) => String(x).trim()).filter(Boolean) : []
      );
      // Must be refreshed on every save too: the step list (Objectives shown/required) depends
      // on the campaign type, which the admin can change from the Basics step.
      setBasicsCampaignType(String(pub?.campaignType || "").trim());
    } catch {
      return;
    }
  }

  function scheduleRefreshFormMeta(nextFormId = initialFormId) {
    // The embedded builder has no wizard step list, so this refresh is not needed there.
    if (embedded) return;
    if (metaRefreshTimerRef.current) window.clearTimeout(metaRefreshTimerRef.current);
    metaRefreshTimerRef.current = window.setTimeout(() => {
      metaRefreshTimerRef.current = null;
      void refreshFormMeta(nextFormId);
    }, 500);
  }

  useEffect(() => () => {
    if (metaRefreshTimerRef.current) window.clearTimeout(metaRefreshTimerRef.current);
  }, []);

  useEffect(() => {
    let alive = true;
    setCategoriesLoading(true);
    (async () => {
      try {
        const res = await getAdminCategories({ page: "1", limit: "200", order: "asc", status: "active" });
        if (!alive) return;
        const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
        const list = Array.isArray(items) ? items : [];
        setCategories(list.filter(isActiveCategory));
      } catch {
        if (!alive) return;
        setCategories([]);
      } finally {
        if (!alive) return;
        setCategoriesLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!initialFormId) {
      setBasicsCategoryIds([]);
      return;
    }

    let alive = true;
    (async () => {
      try {
        const res = await getAdminFormBasics(initialFormId);
        if (!alive) return;
        const d = res?.data?.data || res?.data?.item || res?.data?.basics || res?.data || {};
        const pub = d?.public || {};
        const ids = Array.isArray(pub?.categoryIds) ? pub.categoryIds : [];
        setBasicsCategoryIds(ids.map((x) => String(x).trim()).filter(Boolean));
        setBasicsCampaignType(String(pub?.campaignType || "").trim());
      } catch {
        if (!alive) return;
        setBasicsCategoryIds([]);
        setBasicsCampaignType("");
      }
    })();
    return () => {
      alive = false;
    };
  }, [initialFormId]);

  useEffect(() => {
    if (!initialFormId) {
      setSectionsCompleted({});
      return;
    }

    let alive = true;
    (async () => {
      try {
        const res = await getAdminFormById(initialFormId);
        if (!alive) return;
        const d = res?.data?.item || res?.data?.data || res?.data || {};
        setSectionsCompleted(d?.sectionsCompleted || d?.data?.sectionsCompleted || {});
        setFormStatus(String(d?.status || "").trim().toLowerCase());
      } catch {
        if (!alive) return;
        setSectionsCompleted({});
        setFormStatus("");
      }
    })();
    return () => {
      alive = false;
    };
  }, [initialFormId]);

  // null = the form's basics haven't loaded yet, which preserves the tri-state so the step
  // list doesn't shift once the form loads.
  const [basicsCampaignType, setBasicsCampaignType] = useState(null);

  // Ramadan is driven by the campaign type now, not by the Ramadan Category.
  const isRamadanForm = useMemo(() => {
    if (!initialFormId) return null;
    if (basicsCampaignType === null) return null;

    return String(basicsCampaignType).trim().toLowerCase() === "ramadan";
  }, [initialFormId, basicsCampaignType]);

  useEffect(() => {
    if (!BUILDER_STEPS.includes(step)) {
      goToStep("gift", initialFormId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, initialFormId]);

  const steps = useMemo(
    () => [
      { key: "gift", label: "Gift" },
      { key: "details", label: "Details" },
      { key: "payment", label: "Payment" },
    ],
    []
  );

  const completedKeys = useMemo(() => {
    const s = sectionsCompleted || {};
    const done = new Set();

    if (Boolean(s?.basics)) done.add("basics");
    if (Boolean(s?.goalsDates)) done.add("goals-dates");
    if (Boolean(s?.causes)) done.add("causes");
    if (Boolean(s?.addons)) done.add("addons");
    if (Boolean(s?.media)) done.add("media");
    if (Boolean(s?.unavailablePage)) done.add("unavailable-page");
    if (Boolean(s?.publicDisplay)) done.add("public-display");
    if (isRamadanForm !== false && Boolean(s?.objectives)) done.add("objectives");

    // "Unavailable page" is optional, so it must never gate the Review step.
    const required = steps
      .map((x) => x.key)
      .filter((k) => k !== "review" && k !== "unavailable-page");
    const reviewReady = required.length > 0 && required.every((k) => done.has(k));
    if (reviewReady) done.add("review");

    return done;
  }, [sectionsCompleted, steps, isRamadanForm]);

  if (!campaignId) {
    return (
      <div className="min-w-0 p-4 md:p-6">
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
      </div>
    );
  }

  return (
    <FormWizardShell
      step={step}
      embedded={embedded}
      title={initialFormId ? "Edit Form" : "Create Form"}
      status={formStatus}
      steps={steps}
      completedKeys={completedKeys}
      onStepClick={(nextStep) => navigateToStep(nextStep, initialFormId)}
      onMoveToDraft={moveToDraft}
    >
      {step === "gift" ? (
        <div key="gift" className="space-y-2">
          <BuilderSection
            title="Amounts, fees & currencies"
            sectionKey="amount"
            openSignal={sectionFocus.section === "amount" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "amount"}
            status={sectionStatuses?.amount || null}
          >
          <WizardStepGoalsDates
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            section="gift"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>

          <BuilderSection
            title="Recurring donations"
            sectionKey="recurring"
            openSignal={sectionFocus.section === "recurring" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "recurring"}
            status={sectionStatuses?.recurring || null}
          >
          <WizardStepGoalsDates
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            section="recurring"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>

          <BuilderSection
            title="Funds"
            sectionKey="causes"
            openSignal={sectionFocus.section === "causes" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "causes"}
            status={sectionStatuses?.causes || null}
          >
          <WizardStepCauses
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>

          {isRamadanForm === true ? (
            <BuilderSection
              title="Objectives"
              sectionKey="objectives"
              openSignal={sectionFocus.section === "objectives" ? sectionFocus.nonce : 0}
              highlighted={highlightSection === "objectives"}
              status={sectionStatuses?.objectives || null}
            >
              <WizardStepObjectives
                campaignId={campaignId}
                formId={initialFormId}
                hideFooter
                onSaved={() => scheduleRefreshFormMeta(initialFormId)}
                onExit={() => undefined}
              />
            </BuilderSection>
          ) : null}

          <BuilderSection
            title="Add-ons"
            sectionKey="addons"
            openSignal={sectionFocus.section === "addons" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "addons"}
            status={sectionStatuses?.addons || null}
          >
          <WizardStepAddons
            campaignId={campaignId}
            formId={initialFormId}
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>
          <WizardFooterNav
            saving={savingAll}
            hideSave={embedded}
            embedded={embedded}
            backDisabled
            onBack={() => exitToForms()}
            onSave={async () => {
              const result = await flushAll();
              if (result?.ok) guard?.markClean?.();
            }}
            onNext={() => nextFrom("details")}
          />
        </div>
      ) : step === "details" ? (
        <div key="details" className="space-y-2">
          <BuilderSection
            title="Marketing opt-in"
            sectionKey="marketing"
            openSignal={sectionFocus.section === "marketing" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "marketing"}
            status={sectionStatuses?.marketing || null}
          >
          <WizardStepPublicDisplay
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>

          <BuilderSection
            title="Donation options"
            sectionKey="details"
            openSignal={sectionFocus.section === "details" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "details"}
            status={sectionStatuses?.details || null}
          >
          <WizardStepGoalsDates
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            section="details"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>

          <BuilderSection
            title="Custom Fields"
            sectionKey="notes"
            openSignal={sectionFocus.section === "notes" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "notes"}
            status={sectionStatuses?.notes || null}
          >
          <WizardStepGoalsDates
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            section="notes"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>
          <WizardFooterNav
            saving={savingAll}
            hideSave={embedded}
            embedded={embedded}
            onBack={() => navigateToStep("gift", initialFormId)}
            onSave={async () => {
              const result = await flushAll();
              if (result?.ok) guard?.markClean?.();
            }}
            onNext={() => nextFrom("payment")}
          />
        </div>
      ) : step === "payment" ? (
        <div key="payment" className="space-y-2">
          <BuilderSection
            title="Payment methods"
            sectionKey="payment"
            openSignal={sectionFocus.section === "payment" ? sectionFocus.nonce : 0}
            highlighted={highlightSection === "payment"}
            status={sectionStatuses?.payment || null}
          >
          <WizardStepGoalsDates
            campaignId={campaignId}
            formId={initialFormId}
            mode="donation"
            section="payment"
            hideFooter
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={() => undefined}
          />
          </BuilderSection>
          {reviewNotice}
          <WizardFooterNav
            saving={savingAll}
            hideSave={embedded}
            embedded={embedded}
            onBack={() => navigateToStep("details", initialFormId)}
            onSave={async () => {
              const result = await flushAll();
              if (result?.ok) guard?.markClean?.();
            }}
            onNext={nextToReview}
            nextLabel="Review & Publish"
          />
        </div>
      ) : step === "basics" ? (
        <WizardStepBasics
          campaignId={campaignId}
          initialFormId={initialFormId}
          onSaved={(newFormId) => scheduleRefreshFormMeta(newFormId || initialFormId)}
          onExit={({ nextStep, formId } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep, formId || initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "goals-dates" ? (
        <WizardStepGoalsDates
          campaignId={campaignId}
          formId={initialFormId}
          backDisabled
          mode="donation"
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep, initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "causes" ? (
        <WizardStepCauses
          campaignId={campaignId}
          formId={initialFormId}
          mode="donation"
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              if (nextStep === "objectives") {
                navigateToStep("addons", initialFormId);
              } else {
                navigateToStep(nextStep, initialFormId);
              }
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "objectives" ? (
        isRamadanForm === false ? (
          <WizardStepPlaceholder
            title="Add-ons"
            description="Attach add-ons that donors can optionally include."
            onBack={() => navigateToStep("causes", initialFormId)}
            onNext={() => navigateToStep("media", initialFormId)}
          />
        ) : (
          <WizardStepObjectives
            campaignId={campaignId}
            formId={initialFormId}
            onSaved={() => scheduleRefreshFormMeta(initialFormId)}
            onExit={({ nextStep } = {}) => {
              if (nextStep) {
                navigateToStep(nextStep, initialFormId);
                return;
              }
              exitToForms();
            }}
          />
        )
      ) : step === "addons" ? (
        <WizardStepAddons
          campaignId={campaignId}
          formId={initialFormId}
          backStep="causes"
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep === "media" ? "public-display" : nextStep, initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "media" ? (
        <WizardStepMedia
          campaignId={campaignId}
          formId={initialFormId}
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep, initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "unavailable-page" ? (
        <WizardStepUnavailable
          campaignId={campaignId}
          formId={initialFormId}
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep, initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "public-display" ? (
        <WizardStepPublicDisplay
          campaignId={campaignId}
          formId={initialFormId}
          mode="donation"
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep) {
              navigateToStep(nextStep === "unavailable-page" ? "addons" : nextStep, initialFormId);
              return;
            }
            exitToForms();
          }}
        />
      ) : step === "review" ? (
        <WizardStepReview
          campaignId={campaignId}
          formId={initialFormId}
          isRamadanForm={isRamadanForm}
          onSaved={() => scheduleRefreshFormMeta(initialFormId)}
          onExit={({ nextStep } = {}) => {
            if (nextStep === "finish") {
              exitToForms();
              return;
            }
            if (nextStep) {
              if (nextStep === "objectives") {
                navigateToStep("addons", initialFormId);
              } else {
                navigateToStep(nextStep, initialFormId);
              }
              return;
            }
            exitToForms();
          }}
        />
      ) : (
        <WizardStepPlaceholder
          title="Review"
          description="Review readiness to publish."
          onBack={() => navigateToStep("public-display", initialFormId)}
          onNext={() => exitToForms()}
          nextLabel="Finish"
        />
      )}
    </FormWizardShell>
  );
};

const WizardPageClient = ({
  basePath = "/admin/forms/new",
  onSaved,
  onRequestReview,
  embedded = false,
  focusSection = "",
  focusNonce = 0,
  sectionStatuses = null,
  reviewNotice = null,
}) => (
  <FormEditorGuardProvider>
    <WizardContent
      basePath={basePath}
      onSaved={onSaved}
      onRequestReview={onRequestReview}
      embedded={embedded}
      focusSection={focusSection}
      focusNonce={focusNonce}
      sectionStatuses={sectionStatuses}
      reviewNotice={reviewNotice}
    />
  </FormEditorGuardProvider>
);

export default WizardPageClient;
