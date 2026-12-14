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
import { checkSavedGiftRules } from "../preview/formPublishRules";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  CircleDollarSign,
  CreditCard,
  HeartHandshake,
  Megaphone,
  PackagePlus,
  Repeat,
  SlidersHorizontal,
} from "lucide-react";

// A short description and icon per group, so the left panel reads as distinct feature groups.
const SECTION_META = {
  amount: {
    Icon: CircleDollarSign,
    description: "Currencies, limits and preset gift amounts.",
  },
  recurring: {
    Icon: Repeat,
    description: "Preset schedules and options for recurring gifts.",
  },
  causes: {
    Icon: HeartHandshake,
    description: "Which causes donors can give to.",
  },
  addons: {
    Icon: PackagePlus,
    description: "Optional extras donors can add to a gift.",
  },
  marketing: {
    Icon: Megaphone,
    description: "How the marketing consent checkbox appears.",
  },
  details: {
    Icon: SlidersHorizontal,
    description: "Custom questions and donor privacy settings.",
  },
  payment: {
    Icon: CreditCard,
    description: "Which payment methods this form offers.",
  },
};

function BuilderSection({ title, sectionKey, defaultOpen = true, openSignal = 0, highlighted = false, children }) {
  const formStatus = useWizardFormStatus();
  const locked = isFormLockedStatus(formStatus);
  const [openValues, setOpenValues] = useState(() => (defaultOpen ? ["section"] : []));
  const meta = SECTION_META[sectionKey] || {};
  const Icon = meta.Icon;

  useEffect(() => {
    if (openSignal) setOpenValues(["section"]);
  }, [openSignal]);

  return (
    <Accordion multiple value={openValues} onValueChange={setOpenValues}>
      <AccordionItem
        id={sectionKey ? `builder-section-${sectionKey}` : undefined}
        value="section"
        data-highlighted={highlighted || undefined}
        className={`scroll-mt-4 rounded-xl border px-3.5 transition-shadow sm:px-4 ${
          highlighted ? "border-primary ring-2 ring-primary/40" : ""
        }`}
      >
        <AccordionTrigger className="py-3 hover:decoration-transparent">
          <span className="flex min-w-0 items-start gap-2.5">
            {Icon ? (
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                <Icon className="size-4" />
              </span>
            ) : null}
            <span className="min-w-0">
              <span className="block text-base font-semibold leading-snug text-foreground">{title}</span>
              {meta.description ? (
                <span className="mt-0.5 block text-xs font-normal leading-snug text-muted-foreground">
                  {meta.description}
                </span>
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
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const guard = useFormEditorGuard();
  const lastSaveState = useRef("");
  const metaRefreshTimerRef = useRef(null);
  const [savingAll, setSavingAll] = useState(false);
  const [highlightSection, setHighlightSection] = useState("");

  useEffect(() => {
    if (!focusSection) return undefined;
    setHighlightSection(focusSection);
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`builder-section-${focusSection}`)
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    const timer = window.setTimeout(() => setHighlightSection(""), 2000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [focusSection, focusNonce]);

  async function flushAll() {
    setSavingAll(true);
    try {
      return await guard?.flushAll?.();
    } finally {
      setSavingAll(false);
    }
  }

  async function nextFrom(nextStep) {
    const validated = await guard?.validateAll?.();
    if (validated && validated.ok === false) return;
    const result = await flushAll();
    if (result && result.ok === false) return;
    if (step === "gift") {
      const savedRules = await checkSavedGiftRules(initialFormId);
      if (savedRules.ok === false) {
        toast.error(savedRules.error);
        return;
      }
    }
    if (nextStep) navigateToStep(nextStep, initialFormId);
    else exitToForms();
  }

  async function nextToReview() {
    const validated = await guard?.validateAll?.();
    if (validated && validated.ok === false) return;
    const result = await flushAll();
    if (result && result.ok === false) return;
    const savedRules = await checkSavedGiftRules(initialFormId);
    if (savedRules.ok === false) {
      toast.error(savedRules.error);
      return;
    }
    if (onRequestReview) onRequestReview();
    else exitToForms();
  }

  useEffect(() => {
    if (guard?.saveState === "saved" && lastSaveState.current !== "saved") {
      onSaved?.();
    }
    lastSaveState.current = guard?.saveState || "";
  }, [guard?.saveState, onSaved]);

  const step = searchParams.get("step") || "basics";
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
        <div className="space-y-2">
          <BuilderSection
            title="Amounts & recurring"
            sectionKey="amount"
            openSignal={focusSection === "amount" ? focusNonce : 0}
            highlighted={highlightSection === "amount"}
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
            openSignal={focusSection === "recurring" ? focusNonce : 0}
            highlighted={highlightSection === "recurring"}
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
            title="Causes"
            sectionKey="causes"
            openSignal={focusSection === "causes" ? focusNonce : 0}
            highlighted={highlightSection === "causes"}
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

          <BuilderSection
            title="Add-ons"
            sectionKey="addons"
            openSignal={focusSection === "addons" ? focusNonce : 0}
            highlighted={highlightSection === "addons"}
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
        <div className="space-y-2">
          <BuilderSection
            title="Marketing opt-in"
            sectionKey="marketing"
            openSignal={focusSection === "marketing" ? focusNonce : 0}
            highlighted={highlightSection === "marketing"}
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
            openSignal={focusSection === "details" ? focusNonce : 0}
            highlighted={highlightSection === "details"}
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
          <WizardFooterNav
            saving={savingAll}
            onBack={() => navigateToStep("gift", initialFormId)}
            onSave={async () => {
              const result = await flushAll();
              if (result?.ok) guard?.markClean?.();
            }}
            onNext={() => nextFrom("payment")}
          />
        </div>
      ) : step === "payment" ? (
        <div className="space-y-2">
          <BuilderSection
            title="Payment methods"
            sectionKey="payment"
            openSignal={focusSection === "payment" ? focusNonce : 0}
            highlighted={highlightSection === "payment"}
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
          <WizardFooterNav
            saving={savingAll}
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
}) => (
  <FormEditorGuardProvider>
    <WizardContent
      basePath={basePath}
      onSaved={onSaved}
      onRequestReview={onRequestReview}
      embedded={embedded}
      focusSection={focusSection}
      focusNonce={focusNonce}
    />
  </FormEditorGuardProvider>
);

export default WizardPageClient;
