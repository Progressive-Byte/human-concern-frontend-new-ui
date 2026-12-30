"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useFormEditorGuard } from "./FormEditorGuardProvider";
import { isFormLockedStatus, WizardFormStatusProvider } from "./WizardFormStatus";
import ConfirmDialog from "../../campaigns/components/ConfirmDialog";
import { humanizeFormError } from "@/utils/formValidationMessages";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const COLOR_GREEN = "border-emerald-200 bg-emerald-50 text-emerald-700";
const COLOR_AMBER = "border-amber-200 bg-amber-50 text-amber-700";
const COLOR_RED = "border-red-200 bg-red-50 text-red-700";
const COLOR_GREY = "border-border bg-muted text-muted-foreground";

const SAVE_BADGES = {
  saving: { label: "Saving...", className: COLOR_GREY },
  dirty: { label: "Unsaved changes", className: COLOR_AMBER },
  saved: { label: "All changes saved", className: COLOR_GREEN },
  error: { label: "Save failed", className: COLOR_RED },
};

const FORM_BADGES = {
  draft: { label: "Draft", className: COLOR_AMBER },
  published: { label: "Published", className: COLOR_GREEN },
  archived: { label: "Archived", className: COLOR_GREY },
};

function SaveStatusChip({ state }) {
  const entry = SAVE_BADGES[String(state || "")];
  if (!entry) return null;

  return <Badge variant="outline" className={entry.className}>{entry.label}</Badge>;
}

function StepRow({ index, label, active, completed, clickable, onSelect }) {
  // A step opens only after it is done, and the way through is Next, so say that rather than
  // leaving a grey row that silently ignores clicks.
  const lockedHint = !active && !completed ? "Finish the earlier steps, then press Next" : undefined;

  const content = (
    <>
      <span
        className={`grid size-5 shrink-0 place-items-center rounded-full text-xs font-medium ${
          active
            ? "bg-primary text-primary-foreground"
            : completed
              ? "bg-secondary text-secondary-foreground"
              : "bg-muted text-muted-foreground"
        }`}
      >
        {completed ? <Check className="size-3" /> : index + 1}
      </span>
      <span
        className={`min-w-0 flex-1 truncate text-sm ${
          active ? "font-medium text-foreground" : completed ? "text-foreground" : "text-muted-foreground"
        }`}
      >
        {label}
      </span>
    </>
  );

  if (clickable) {
    return (
      <Button
        type="button"
        variant={active ? "secondary" : "ghost"}
        onClick={onSelect}
        aria-current={active ? "step" : undefined}
        title={lockedHint}
        className="h-auto w-full justify-start gap-2.5 rounded-md px-2 py-1.5 text-left"
      >
        {content}
      </Button>
    );
  }

  return (
    <div
      aria-current={active ? "step" : undefined}
      title={lockedHint}
      className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left ${active ? "bg-secondary" : ""}`}
    >
      {content}
    </div>
  );
}

const FormWizardShell = ({
  step = "basics",
  title = "Create Form",
  status = "",
  steps,
  completedKeys,
  onStepClick,
  onMoveToDraft,
  embedded = false,
  children,
}) => {
  const guard = useFormEditorGuard();
  const [stepsOpen, setStepsOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const statusKey = String(status || "").trim().toLowerCase();
  const isLocked = isFormLockedStatus(statusKey);
  const statusMeta = FORM_BADGES[statusKey];
  const saveError = guard?.saveError;
  const list = Array.isArray(steps) && steps.length ? steps : [
    { key: "basics", label: "Basics" },
    { key: "goals-dates", label: "Goals & Dates" },
    { key: "causes", label: "Funds & Designation" },
    { key: "objectives", label: "Objectives" },
    { key: "addons", label: "Add-ons" },
    { key: "media", label: "Media" },
    { key: "public-display", label: "Public Display" },
    { key: "review", label: "Review" },
  ];
  const done = completedKeys instanceof Set ? completedKeys : new Set(Array.isArray(completedKeys) ? completedKeys : []);
  const currentIndex = Math.max(0, list.findIndex((item) => item.key === step));
  const currentStep = list[currentIndex] || list[0] || { label: "Form" };
  const progress = list.length ? ((currentIndex + 1) / list.length) * 100 : 0;

  function chooseStep(key) {
    setStepsOpen(false);
    if (key !== step) onStepClick?.(key);
  }

  async function confirmMoveToDraft() {
    if (!onMoveToDraft) return;
    setMoving(true);
    try {
      await onMoveToDraft();
      setMoveOpen(false);
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className={`min-w-0 ${embedded ? "" : "p-3 sm:p-4 md:p-6"}`}>
      <div className={`w-full ${embedded ? "space-y-3" : "space-y-4 md:space-y-6"}`}>
        {embedded ? (
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
            {isLocked ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground">
                  {statusKey === "published"
                    ? "This form is published. Move it to Draft to edit."
                    : "This form is archived."}
                </p>
                {statusKey === "published" && onMoveToDraft ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => setMoveOpen(true)}>
                    Move to Draft and Edit
                  </Button>
                ) : null}
              </div>
            ) : (
              <span />
            )}
            {isLocked ? (
              <Badge variant="outline" className={COLOR_GREY}>Read-only</Badge>
            ) : (
              <span className="flex items-center gap-2">
                <span className="hidden text-xs text-muted-foreground sm:inline">Changes save automatically</span>
                <SaveStatusChip state={guard?.saveState} />
              </span>
            )}
          </div>
        ) : (
        <>
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="line-clamp-2 break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">{title}</h1>
              {statusMeta ? (
                <Badge variant="outline" className={statusMeta.className}>
                  {statusMeta.label}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">
              {statusKey === "published"
                ? "Published forms are read-only."
                : statusKey === "archived"
                ? "Archived forms are read-only here."
                : (
                  <>
                    Your work saves as you type — you can leave and come back later. Fill in the
                    fields marked <span className="font-semibold text-destructive">*</span> before you
                    click <span className="font-medium text-foreground">Next</span>, and finish every
                    step before you <span className="font-medium text-foreground">publish</span>.
                  </>
                )}
            </p>
            {statusKey !== "published" && statusKey !== "archived" ? (
              <p className="mt-1 text-xs text-muted-foreground">
                These settings belong to this form, not to the campaign.
              </p>
            ) : null}
          </div>

          {isLocked ? (
            <Badge variant="outline" className={COLOR_GREY}>Read-only</Badge>
          ) : (
            <SaveStatusChip state={guard?.saveState} />
          )}
        </header>

        {statusKey === "published" && onMoveToDraft ? (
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
        </>
        )}

        <div className="flex items-start gap-4 lg:gap-6">
          {embedded ? null : (
          <aside className="sticky top-4 hidden max-h-[calc(100dvh-2rem)] w-[220px] shrink-0 overflow-y-auto lg:block">
            <Card size="sm" className="gap-1 py-2">
              <CardHeader className="px-3 pb-0">
                <CardTitle className="text-xs font-medium text-muted-foreground">Form steps</CardTitle>
              </CardHeader>
              <CardContent className="px-1.5">
              <nav className="space-y-0.5" aria-label="Form steps">
                {list.map((item, index) => {
                  const active = item.key === step;
                  const completed = done.has(item.key);
                      const clickable = Boolean(onStepClick) && !active;

                  return (
                    <StepRow
                      key={item.key}
                      index={index}
                      label={item.label}
                      active={active}
                      completed={completed}
                      clickable={clickable}
                      onSelect={() => chooseStep(item.key)}
                    />
                  );
                })}
              </nav>
              </CardContent>
            </Card>
          </aside>
          )}

          <div className="min-w-0 flex-1 space-y-3 sm:space-y-4 md:space-y-6">
            {embedded ? null : (
            <Card size="sm" className="flex-row items-center gap-3 px-3 py-3 lg:hidden">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  Step {currentIndex + 1} of {list.length}
                </p>
                <p className="truncate text-sm font-medium text-foreground">{currentStep.label}</p>
                <Progress value={progress} className="mt-1.5 h-1" />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setStepsOpen(true)} aria-haspopup="dialog">
                Steps
              </Button>
            </Card>
            )}

            {saveError ? (
              <Alert variant="destructive">
                <AlertDescription>
                  <span className="font-semibold">Save failed:</span> {humanizeFormError(saveError)}
                </AlertDescription>
              </Alert>
            ) : null}

            <WizardFormStatusProvider value={statusKey}>
              {children}
            </WizardFormStatusProvider>
          </div>
        </div>
      </div>

      <Sheet open={stepsOpen} onOpenChange={setStepsOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Form steps</SheetTitle>
          </SheetHeader>
          <nav className="space-y-0.5 px-3 pb-3" aria-label="Form steps">
            {list.map((item, index) => {
              const active = item.key === step;
              const completed = done.has(item.key);
              const clickable = Boolean(onStepClick) && !active;

              return (
                <StepRow
                  key={item.key}
                  index={index}
                  label={item.label}
                  active={active}
                  completed={completed}
                  clickable={clickable}
                  onSelect={() => chooseStep(item.key)}
                />
              );
            })}
          </nav>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={moveOpen}
        title="Move this form to Draft?"
        description="Donors will no longer see it until you publish again. This unlocks the form for editing."
        confirmText="Move to Draft and Edit"
        cancelText="Cancel"
        loading={moving}
        onConfirm={confirmMoveToDraft}
        onClose={() => setMoveOpen(false)}
      />
    </div>
  );
};

export default FormWizardShell;
