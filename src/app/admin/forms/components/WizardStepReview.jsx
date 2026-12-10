"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminFormReview, publishAdminForm, unpublishAdminForm } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { getCurrencyLabel, normalizeSupportedCurrencyCodes } from "@/utils/currencies";
import { getFormErrorMessage, humanizeFormError } from "@/utils/formValidationMessages";
import StepErrorSummary from "./StepErrorSummary";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function normalizeReviewResponse(res) {
  return res?.data?.data || res?.data || {};
}

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return [value];
  return [];
}

function formatISODate(dateStr) {
  const s = String(dateStr || "").trim();
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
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

function getGoalsDateCurrencies(goalsDates) {
  const raw = Array.isArray(goalsDates?.currencies) ? goalsDates.currencies : goalsDates?.currency ? [goalsDates.currency] : [];
  return normalizeSupportedCurrencyCodes(raw);
}

function Chip({ children }) {
  return <Badge variant="outline">{children}</Badge>;
}

function SummaryCard({ label, onEdit, children, errors }) {
  const errorList = toArray(errors);
  return (
    <Card className="gap-0 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</div>
        {onEdit ? (
          <Button type="button" variant="link" size="sm" onClick={onEdit} className="h-auto p-0 text-xs">
            Edit
          </Button>
        ) : (
          <div />
        )}
      </div>

      {errorList.length ? (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>
            {errorList.map((e, idx) => (
              <div key={`${idx}-${String(e)}`}>{humanizeFormError(String(e))}</div>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-3">{children}</div>
    </Card>
  );
}

const WizardStepReview = ({ campaignId, formId, isRamadanForm, onExit, onSaved }) => {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [topError, setTopError] = useState("");

  const [review, setReview] = useState(null);

  const data = useMemo(() => (review && typeof review === "object" ? review : null), [review]);
  const errorsBySection = data?.errorsBySection || {};
  const canPublish = Boolean(data?.canPublish);

  const form = data?.form || {};
  const basics = form?.basics || {};

  const goalsDates = form?.goalsDates || {};
  const causes = Array.isArray(form?.causes) ? form.causes : [];
  const objectives = Array.isArray(form?.objectives) ? form.objectives : [];
  const addOns = Array.isArray(form?.addOns) ? form.addOns : [];

  const showObjectivesSection = isRamadanForm !== false && objectives.length > 0;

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
        const res = await getAdminFormReview(formId);
        if (!alive) return;
        setReview(normalizeReviewResponse(res));
      } catch (e) {
        if (!alive) return;
        setReview(null);
        setTopError(getFormErrorMessage(e, "We couldn’t load the review. Please try again."));
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [formId]);

  async function publish() {
    setTopError("");

    if (!campaignId) {
      toast.error("This form is not linked to a campaign. Go back and choose a campaign.");
      return;
    }
    if (!formId) {
      toast.error("Finish Basics first to create the form.");
      return;
    }
    if (!canPublish) {
      toast.error("Finish the sections marked below before publishing.");
      return;
    }

    setPublishing(true);
    try {
      await publishAdminForm(formId);
      toast.success("Form published");
      onSaved?.();
      onExit?.({ nextStep: "finish" });
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t publish this form. Please try again.");
      setTopError(msg);
      toast.error(msg);
    } finally {
      setPublishing(false);
    }
  }

  async function createOrMoveToDraft() {
    setTopError("");

    if (!formId) {
      toast.error("Finish Basics first to create the form.");
      return;
    }

    const currentStatus = String(form?.status || "").trim().toLowerCase();
    if (currentStatus !== "published") {
      toast.success("Draft saved");
      onSaved?.();
      onExit?.({ nextStep: "finish" });
      return;
    }

    setDrafting(true);
    try {
      await unpublishAdminForm(formId);
      toast.success("Moved to draft");
      onSaved?.();
      onExit?.({ nextStep: "finish" });
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t move this form to Draft. Please try again.");
      setTopError(msg);
      toast.error(msg);
    } finally {
      setDrafting(false);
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
      <StepErrorSummary topError={topError} errors={errorsBySection} />

      <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-4 md:p-5">
        <div>
          <h2 className="text-lg font-semibold leading-tight text-foreground">Review Campaign</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Review all details before publishing your form</p>
        </div>

        {loading ? (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-[110px] rounded-xl" />
            ))}
          </div>
        ) : !data ? (
          <Alert variant="destructive" className="mt-5">
            <AlertDescription>We couldn’t load the review. Please try again.</AlertDescription>
          </Alert>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <SummaryCard
              label="Basics"
              onEdit={() => onExit?.({ nextStep: "basics" })}
              errors={errorsBySection?.basics}
            >
              <div className="text-[14px] font-semibold text-foreground">{basics?.displayName || "—"}</div>
              {basics?.description ? (
                <div className="mt-1 text-xs leading-snug text-muted-foreground">
                  {String(basics.description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {basics?.campaignType ? <Chip>{String(basics.campaignType)}</Chip> : null}
                {isRamadanForm === true ? <Chip>Ramadan</Chip> : null}
              </div>
            </SummaryCard>

            <SummaryCard label="Goals & Timeline" onEdit={() => onExit?.({ nextStep: "goals-dates" })} errors={errorsBySection?.goalsDates}>
              <div className="space-y-2">
                {getGoalsDateCurrencies(goalsDates).length ? (
                  <div className="flex flex-wrap gap-2">
                    {getGoalsDateCurrencies(goalsDates).map((code) => (
                      <Chip key={code}>{getCurrencyLabel(code)}</Chip>
                    ))}
                  </div>
                ) : null}
                {goalsDates?.goalAmount ? (
                  <div className="text-[14px] font-semibold text-foreground">
                    {formatMoney(goalsDates.goalAmount, getGoalsDateCurrencies(goalsDates)[0] || goalsDates?.currency)} goal
                  </div>
                ) : null}
                <div className="text-xs text-muted-foreground">
                  {formatISODate(goalsDates?.startAt) || "—"}
                  {goalsDates?.endAt ? ` — ${formatISODate(goalsDates.endAt) || "—"}` : ""}
                </div>
                <div className="flex flex-wrap gap-2">
                  {Boolean(goalsDates?.allowRecurringDonations) ? <Chip>Recurring Enabled</Chip> : null}
                  {Boolean(goalsDates?.enableTipping) ? <Chip>Tipping Enabled</Chip> : null}
                  {Boolean(goalsDates?.allowAnonymousDonations) ? <Chip>Anonymous Allowed</Chip> : null}
                </div>
              </div>
            </SummaryCard>

            <SummaryCard label="Causes" onEdit={() => onExit?.({ nextStep: "causes" })} errors={errorsBySection?.causes}>
              <div className="flex flex-wrap gap-2">
                {causes.length ? (
                  causes.map((c) => {
                    const id = String(c?.id || c?._id || c?.slug || c?.name || "").trim();
                    const emoji = String(c?.iconEmoji || "").trim();
                    const name = String(c?.name || "").trim();
                    return (
                      <Chip key={id}>
                        {emoji ? <span className="mr-1">{emoji}</span> : null}
                        <span>{name || "—"}</span>
                      </Chip>
                    );
                  })
                ) : (
                  <div className="text-xs text-muted-foreground">No causes selected.</div>
                )}
              </div>
            </SummaryCard>

            {showObjectivesSection ? (
              <SummaryCard
                label="Objectives"
                onEdit={isRamadanForm === false ? null : () => onExit?.({ nextStep: "objectives" })}
                errors={errorsBySection?.objectives}
              >
                <div className="flex flex-wrap gap-2">
                  {objectives.map((o) => {
                    const id = String(o?.id || o?._id || o?.name || "").trim();
                    const name = String(o?.name || "").trim();
                    return <Chip key={id}>{name || "—"}</Chip>;
                  })}
                </div>
              </SummaryCard>
            ) : null}

            <SummaryCard label="Add-ons" onEdit={() => onExit?.({ nextStep: "addons" })} errors={errorsBySection?.addons}>
              {addOns.length ? (
                <div className="space-y-2">
                  {addOns.map((a) => {
                    const id = String(a?.id || a?._id || a?.addonName || "").trim();
                    const emoji = String(a?.iconEmoji || "").trim();
                    const name = String(a?.addonName || "").trim();
                    const amount = a?.amount;
                    const amountLabel = String(a?.amountFieldLabel || "Amount").trim();
                    return (
                      <div key={id} className="text-xs text-foreground">
                        <span className="mr-1">{emoji}</span>
                        <span className="font-semibold">{name}</span>
                        {amount !== undefined && amount !== null ? (
                          <span className="text-muted-foreground"> — {amountLabel}: {formatMoney(amount, getGoalsDateCurrencies(goalsDates)[0] || goalsDates?.currency || "USD")}</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs text-muted-foreground">No add-ons selected.</div>
              )}
            </SummaryCard>

            <SummaryCard
              label="Unavailable page"
              onEdit={() => onExit?.({ nextStep: "unavailable-page" })}
            >
              <div className="text-[14px] font-semibold text-foreground">
                {String(form?.unavailablePage?.title || "").trim() || "Default page"}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Shown on the public page while this form is not published.
              </div>
            </SummaryCard>
          </div>
        )}
      </Card>

      {data && !canPublish ? (
        <Alert variant="destructive">
          <AlertDescription>Finish the sections marked below before publishing.</AlertDescription>
        </Alert>
      ) : null}

      <div className="sticky bottom-0">
        <Card className="gap-0 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onExit?.({ nextStep: "public-display" })}
              disabled={publishing || drafting}
            >
              Back
            </Button>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={createOrMoveToDraft}
                disabled={publishing || drafting}
              >
                {drafting
                  ? "Saving..."
                  : String(form?.status || "").trim().toLowerCase() === "published"
                    ? "Move to Draft"
                    : "Create as Draft"}
              </Button>
              <a
                href={`/admin/forms/preview/1?formId=${encodeURIComponent(formId)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={publishing || drafting || loading}
                tabIndex={publishing || drafting || loading ? -1 : 0}
                onClick={(e) => {
                  if (publishing || drafting || loading) e.preventDefault();
                }}
                className={`${buttonVariants({ variant: "outline" })} ${
                  publishing || drafting || loading ? "pointer-events-none cursor-not-allowed opacity-50" : ""
                }`}
              >
                Preview Donation Form
              </a>
              <Button
                type="button"
                onClick={publish}
                disabled={publishing || drafting || !canPublish}
              >
                {publishing ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
export default WizardStepReview;
