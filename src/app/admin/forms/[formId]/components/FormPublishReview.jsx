"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getAdminFormReview, publishAdminForm, unpublishAdminForm } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { getCurrencyLabel, normalizeSupportedCurrencyCodes } from "@/utils/currencies";
import { getFormErrorMessage, humanizeFormError } from "@/utils/formValidationMessages";
import { checkSavedGiftRules } from "../../preview/formPublishRules";
import { refineCampaignDetailsErrors, routeGoalAmountErrors, sectionErrorMessages } from "../../components/builder/sectionMeta";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function normalizeReview(res) {
  return res?.data?.data || res?.data || {};
}

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
}

function hasErrors(value) {
  return Array.isArray(value) ? value.length > 0 : Boolean(value);
}

function errorHint(value) {
  const list = sectionErrorMessages(value);
  if (!list.length) return "";
  return list.length > 1 ? `${list[0]} +${list.length - 1} more` : list[0];
}

function formatDate(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

function formatMoney(amount, currency) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  const c = String(currency || "").trim() || "USD";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: c }).format(n);
  } catch {
    return `${c} ${n}`;
  }
}

function Chip({ children }) {
  return <Badge variant="outline">{children}</Badge>;
}

function SummaryCard({ label, onEdit, errors, children }) {
  const list = toArray(errors);
  return (
    <Card size="sm" className="gap-3">
      <CardHeader>
        <CardTitle className="text-sm">{label}</CardTitle>
        {onEdit ? (
          <CardAction>
            <Button type="button" variant="link" size="sm" onClick={onEdit} className="h-auto p-0 text-xs">
              Edit
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {list.length ? (
          <Alert variant="destructive" className="mb-3">
            <AlertDescription>
              {list.map((message, index) => (
                <div key={`${index}-${String(message)}`}>{humanizeFormError(String(message))}</div>
              ))}
            </AlertDescription>
          </Alert>
        ) : null}
        {children}
      </CardContent>
    </Card>
  );
}

const FormPublishReview = ({ formId, campaignId, formKind, status, onBack, active = true, basePath = "", localAmountErrors = [] }) => {
  const router = useRouter();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [topError, setTopError] = useState("");
  const [review, setReview] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [confirmDraftOpen, setConfirmDraftOpen] = useState(false);

  const isPublished = String(status || "").trim().toLowerCase() === "published";

  useEffect(() => {
    if (!formId) {
      setLoading(false);
      return undefined;
    }
    if (!active) return undefined;

    let alive = true;
    setLoading(true);
    setTopError("");

    (async () => {
      try {
        const res = await getAdminFormReview(formId);
        if (!alive) return;
        setReview(normalizeReview(res));
      } catch (e) {
        if (!alive) return;
        setReview(null);
        setTopError(getFormErrorMessage(e, "We couldn’t load the review. Please try again."));
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId, active]);

  const form = review?.form || {};
  const basics = form.basics || {};
  const goals = form.goalsDates || {};
  const causes = Array.isArray(form.causes) ? form.causes : [];
  const categories = Array.isArray(form.categories) ? form.categories : [];
  const objectives = Array.isArray(form.objectives) ? form.objectives : [];
  const addOns = Array.isArray(form.addOns) ? form.addOns : [];
  const routedErrorsBySection = routeGoalAmountErrors(review?.errorsBySection || {});
  const extraAmountErrors = Array.isArray(localAmountErrors) ? localAmountErrors.filter(Boolean) : [];
  const errorsBySection = extraAmountErrors.length
    ? {
        ...routedErrorsBySection,
        amount: Array.from(
          new Set([...sectionErrorMessages(routedErrorsBySection.amount), ...extraAmountErrors])
        ),
      }
    : routedErrorsBySection;
  const campaignDetailsErrors = refineCampaignDetailsErrors(errorsBySection?.campaignDetails, {
    campaignType: basics.campaignType,
    categoryIds: categories,
  });
  const canPublish = Boolean(review?.canPublish);
  const isRamadan = String(basics.campaignType || "").trim().toLowerCase() === "ramadan";

  const currencies = useMemo(() => {
    const raw = Array.isArray(goals.currency) ? goals.currency : goals.currency ? [goals.currency] : [];
    return normalizeSupportedCurrencyCodes(raw);
  }, [goals.currency]);
  const primaryCurrency = currencies[0] || "USD";

  function goTo(target, section = "") {
    const params = new URLSearchParams();
    params.set("formId", formId);
    if (campaignId) params.set("campaignId", campaignId);
    if (formKind) params.set("formKind", formKind);
    if (target === "details") {
      params.set("tab", "details");
      if (section) params.set("section", section);
    } else {
      params.set("tab", "edit");
      params.set("step", target);
      if (section) params.set("section", section);
    }
    router.push(`${basePath || `/admin/forms/${formId}`}?${params.toString()}`);
  }

  async function publish() {
    setTopError("");
    if (!canPublish) {
      toast.error("Finish the sections marked below before publishing.");
      return;
    }
    setPublishing(true);
    try {
      const rules = await checkSavedGiftRules(formId);
      if (rules.ok === false) {
        setTopError(rules.error || "Check the donation settings before publishing.");
        toast.error(rules.error);
        return;
      }
      await publishAdminForm(formId);
      toast.success("Form published");
      window.location.reload();
    } catch (e) {
      const message = getFormErrorMessage(e, "We couldn’t publish this form. Please try again.");
      setTopError(message);
      toast.error(message);
    } finally {
      setPublishing(false);
    }
  }

  async function moveToDraft() {
    setTopError("");
    setDrafting(true);
    try {
      await unpublishAdminForm(formId);
      toast.success("Moved to draft");
      window.location.reload();
    } catch (e) {
      const message = getFormErrorMessage(e, "We couldn’t move this form to Draft. Please try again.");
      setTopError(message);
      toast.error(message);
    } finally {
      setDrafting(false);
    }
  }

  const attentionItems = [
    hasErrors(errorsBySection?.basics)
      ? { key: "basics", label: "Basics", hint: errorHint(errorsBySection?.basics), onEdit: () => goTo("details", "basics") }
      : null,
    hasErrors(campaignDetailsErrors)
      ? { key: "campaignDetails", label: "Campaign details", hint: errorHint(campaignDetailsErrors), onEdit: () => goTo("details", "campaign-details") }
      : null,
    hasErrors(errorsBySection?.goalsDates)
      ? { key: "goalsDates", label: "Goal & timeline", hint: errorHint(errorsBySection?.goalsDates), onEdit: () => goTo("details", "goals") }
      : null,
    hasErrors(errorsBySection?.amount)
      ? { key: "amount", label: "Donation amounts", hint: errorHint(errorsBySection?.amount), onEdit: () => goTo("gift", "amount") }
      : null,
    hasErrors(errorsBySection?.causes)
      ? { key: "causes", label: "Causes", hint: errorHint(errorsBySection?.causes), onEdit: () => goTo("gift", "causes") }
      : null,
    hasErrors(errorsBySection?.addons)
      ? { key: "addons", label: "Add-ons", hint: errorHint(errorsBySection?.addons), onEdit: () => goTo("gift", "addons") }
      : null,
    hasErrors(errorsBySection?.media)
      ? { key: "media", label: "Media", hint: errorHint(errorsBySection?.media), onEdit: () => goTo("details", "media") }
      : null,
    hasErrors(errorsBySection?.objectives)
      ? { key: "objectives", label: "Objectives", hint: errorHint(errorsBySection?.objectives), onEdit: isRamadan ? () => goTo("gift", "objectives") : null }
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {topError ? (
        <Alert variant="destructive">
          <AlertDescription>{topError}</AlertDescription>
        </Alert>
      ) : null}

      {!loading && review && !isPublished && !canPublish ? (
        attentionItems.length ? (
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {attentionItems.length} {attentionItems.length === 1 ? "section needs" : "sections need"} attention
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Fix these before publishing.</p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {attentionItems.map((item) => (
                  <Button
                    key={item.key}
                    type="button"
                    variant="outline"
                    onClick={item.onEdit}
                    disabled={!item.onEdit}
                    className="h-auto w-full flex-col items-start justify-start gap-0.5 whitespace-normal py-2.5 text-left"
                  >
                    <span className="text-sm font-medium">{item.label}</span>
                    {item.hint ? (
                      <span className="text-xs font-normal text-destructive">{item.hint}</span>
                    ) : null}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Alert variant="destructive">
            <AlertDescription>This form is not ready to publish. Fix the sections marked below.</AlertDescription>
          </Alert>
        )
      ) : null}
      {!loading && review && !isPublished && canPublish ? (
        <Alert className="border-emerald-200 bg-emerald-50">
          <CheckCircle2 className="text-emerald-600" />
          <AlertDescription className="text-emerald-700">
            All checks passed. This form is ready to publish.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Review &amp; Publish</CardTitle>
          <CardAction>
            <Badge variant="outline">{isPublished ? "Published" : "Draft"}</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-[120px] rounded-xl" />
              ))}
            </div>
          ) : !review ? (
            <Alert variant="destructive">
              <AlertDescription>We couldn’t load the review. Please try again.</AlertDescription>
            </Alert>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <SummaryCard label="Basics" errors={errorsBySection?.basics} onEdit={() => goTo("details", "basics")}>
                <div className="text-sm font-semibold text-foreground">{basics.displayName || "—"}</div>
                {basics.description ? (
                  <div className="mt-1 text-xs leading-snug text-muted-foreground">
                    {String(basics.description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}
                  </div>
                ) : null}
              </SummaryCard>

              <SummaryCard label="Campaign details" errors={campaignDetailsErrors} onEdit={() => goTo("details", "campaign-details")}>
                <div className="flex flex-wrap gap-2">
                  <Chip>
                    {basics.campaignType
                      ? basics.campaignType[0].toUpperCase() + basics.campaignType.slice(1)
                      : "Normal"}
                  </Chip>
                  {categories.map((category) => (
                    <Chip key={category.id || category.name}>
                      {category.iconEmoji ? <span className="mr-1">{category.iconEmoji}</span> : null}
                      {category.name || "—"}
                    </Chip>
                  ))}
                </div>
                {categories.length === 0 ? (
                  <div className="mt-1 text-xs text-muted-foreground">No categories selected.</div>
                ) : null}
                {basics.collaborationOrganizationName || basics.collaborationOrganizationImage ? (
                  <div className="mt-2 text-xs text-muted-foreground">
                    Collaborating with{" "}
                    <span className="font-medium text-foreground">
                      {basics.collaborationOrganizationName || "a partner organization"}
                    </span>
                  </div>
                ) : null}
              </SummaryCard>

              <SummaryCard
                label="Goal & timeline"
                errors={errorsBySection?.goalsDates}
                onEdit={() => goTo("details", "goals")}
              >
                {goals.goalAmount ? (
                  <div className="text-sm font-semibold text-foreground">
                    {formatMoney(goals.goalAmount, primaryCurrency)} goal
                  </div>
                ) : null}
                <div className="mt-1 text-xs text-muted-foreground">
                  {formatDate(goals.startAt) || "—"}
                  {goals.endAt ? ` — ${formatDate(goals.endAt) || "—"}` : ""}
                </div>
              </SummaryCard>

              <SummaryCard label="Donation amounts" errors={errorsBySection?.amount} onEdit={() => goTo("gift", "amount")}>
                <div className="flex flex-wrap gap-2">
                  {currencies.map((code) => (
                    <Chip key={code}>{getCurrencyLabel(code)}</Chip>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {goals.allowRecurringDonations ? <Chip>Recurring enabled</Chip> : null}
                  {goals.enableTipping ? <Chip>Tipping enabled</Chip> : null}
                  {goals.showGlobalNote ? <Chip>Global notes</Chip> : null}
                </div>
              </SummaryCard>

              <SummaryCard label="Causes" errors={errorsBySection?.causes} onEdit={() => goTo("gift", "causes")}>
                <div className="flex flex-wrap gap-2">
                  {causes.length ? (
                    causes.map((cause) => (
                      <Chip key={cause.id || cause.name}>
                        {cause.iconEmoji ? <span className="mr-1">{cause.iconEmoji}</span> : null}
                        {cause.name || "—"}
                      </Chip>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No causes selected.</span>
                  )}
                </div>
              </SummaryCard>

              <SummaryCard label="Add-ons" errors={errorsBySection?.addons} onEdit={() => goTo("gift", "addons")}>
                {addOns.length ? (
                  <div className="space-y-1.5">
                    {addOns.map((addon) => (
                      <div key={addon.id || addon.addonName} className="text-xs text-foreground">
                        {addon.iconEmoji ? <span className="mr-1">{addon.iconEmoji}</span> : null}
                        <span className="font-semibold">{addon.addonName || "—"}</span>
                        {addon.amount ? (
                          <span className="text-muted-foreground">
                            {" "}— {addon.amountFieldLabel || "Amount"}: {formatMoney(addon.amount, primaryCurrency)}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">No add-ons selected.</span>
                )}
              </SummaryCard>

              <SummaryCard label="Media" errors={errorsBySection?.media} onEdit={() => goTo("details", "media")}>
                <div className="text-xs text-muted-foreground">
                  {errorsBySection?.media?.length ? "Finish the media section." : "Thumbnail uploaded and ready."}
                </div>
              </SummaryCard>

              <SummaryCard label="Public display" onEdit={() => goTo("details", "public-display")}>
                <div className="text-xs text-muted-foreground">
                  Marketing opt-in: {form.publicDisplay?.marketingConsentMode || "checked"}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {form.publicDisplay?.showProgressBar !== false ? <Chip>Progress bar</Chip> : null}
                  {form.publicDisplay?.showStartEndDates !== false ? <Chip>Dates</Chip> : null}
                  {form.publicDisplay?.showDonorCount !== false ? <Chip>Donor count</Chip> : null}
                </div>
              </SummaryCard>

              {objectives.length || isRamadan || hasErrors(errorsBySection?.objectives) ? (
                <SummaryCard
                  label="Objectives"
                  errors={errorsBySection?.objectives}
                  onEdit={isRamadan ? () => goTo("gift", "objectives") : undefined}
                >
                  {objectives.length ? (
                    <div className="flex flex-wrap gap-2">
                      {objectives.map((objective) => (
                        <Chip key={objective.id || objective.name}>{objective.name || "—"}</Chip>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">No objectives selected.</span>
                  )}
                </SummaryCard>
              ) : null}

              <SummaryCard label="Unavailable page" onEdit={() => goTo("details", "unavailable-page")}>
                <div className="text-sm font-semibold text-foreground">
                  {String(form.unavailablePage?.title || "").trim() || "Default page"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Shown on the public page while this form is not published.
                </div>
              </SummaryCard>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-0 z-10">
        <Card className="px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {onBack ? (
              <Button type="button" variant="outline" onClick={onBack} disabled={publishing || drafting}>
                Back
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground sm:text-sm">
                {isPublished
                  ? "This form is live."
                  : canPublish
                    ? "Ready to publish."
                    : attentionItems.length
                      ? `${attentionItems.length} ${attentionItems.length === 1 ? "section needs" : "sections need"} attention.`
                      : "Some sections need attention."}
              </span>
            )}

            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <a
                href={`/admin/forms/preview/1?formId=${encodeURIComponent(formId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                Preview Donation Form
              </a>

              {isPublished ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDraftOpen(true)}
                  disabled={publishing || drafting}
                  className="w-full sm:w-auto"
                >
                  {drafting ? "Moving..." : "Move to Draft"}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={publish}
                  disabled={loading || publishing || drafting || !canPublish}
                  title={!canPublish ? "Fix all sections marked below to enable Publish" : undefined}
                  className="w-full sm:w-auto"
                >
                  {publishing ? "Publishing..." : "Publish"}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmDraftOpen}
        title="Move this form to Draft?"
        description="Donors will no longer see it until you publish again. This unlocks the form for editing."
        confirmText="Move to Draft"
        cancelText="Cancel"
        loading={drafting}
        onConfirm={async () => {
          await moveToDraft();
          setConfirmDraftOpen(false);
        }}
        onClose={() => setConfirmDraftOpen(false)}
      />
    </div>
  );
};

export default FormPublishReview;
