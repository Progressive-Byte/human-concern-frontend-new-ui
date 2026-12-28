"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const CONFIG = {
  pause: {
    title: "Pause Schedule",
    description: "Your future payments will be paused. You can resume at any time.",
    inputLabel: "Reason",
    inputPlaceholder: "e.g. Temporary financial constraints",
    required: false,
    confirmLabel: "Pause Schedule",
    confirmingLabel: "Pausing…",
    dismissLabel: "Cancel",
    confirmClass: "bg-amber-600 text-white hover:bg-amber-700",
  },
  resume: {
    title: "Resume Schedule",
    description: "Select the date from which your future payments should resume.",
    inputLabel: "Resume from date",
    required: true,
    confirmLabel: "Resume Schedule",
    confirmingLabel: "Resuming…",
    dismissLabel: "Cancel",
    confirmClass: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  cancel: {
    title: "Cancel Schedule",
    description:
      "This will permanently cancel your schedule. Future payments will stop and this action cannot be undone.",
    inputLabel: "Reason",
    inputPlaceholder: "e.g. No longer needed",
    required: false,
    confirmLabel: "Cancel Schedule",
    confirmingLabel: "Cancelling…",
    dismissLabel: "Keep Schedule",
    confirmVariant: "destructive",
  },
};

function toDateInputValue(date) {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseDate(value) {
  const text = String(value || "").trim();
  if (!text) return undefined;
  const date = new Date(`${text}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function ScheduleActionModal({ mode, open, onClose, onConfirm, loading, error }) {
  const [value, setValue] = useState("");
  const cfg = CONFIG[mode];

  useEffect(() => {
    if (!open) return;
    if (mode === "resume") {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setValue(toDateInputValue(tomorrow));
    } else {
      setValue("");
    }
  }, [open, mode]);

  if (!open || !cfg) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const handleConfirm = () => {
    if (mode === "resume") {
      onConfirm(value ? new Date(value).toISOString() : "");
    } else {
      onConfirm(value.trim());
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{cfg.title}</DialogTitle>
          <DialogDescription>{cfg.description}</DialogDescription>
        </DialogHeader>

        <Field>
          {mode === "resume" ? (
            <FieldLabel id="schedule-action-resume-label">{cfg.inputLabel}</FieldLabel>
          ) : (
            <FieldLabel htmlFor={`schedule-action-${mode}`}>
              {cfg.inputLabel}
              {!cfg.required ? (
                <span className="font-normal text-muted-foreground"> (optional)</span>
              ) : null}
            </FieldLabel>
          )}

          {mode === "resume" ? (
            <div
              role="group"
              aria-labelledby="schedule-action-resume-label"
              className="rounded-lg border"
            >
              <Calendar
                mode="single"
                selected={parseDate(value)}
                onSelect={(day) => {
                  if (day) setValue(toDateInputValue(day));
                }}
                disabled={[{ before: today }]}
                defaultMonth={parseDate(value)}
              />
            </div>
          ) : (
            <Input
              id={`schedule-action-${mode}`}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={cfg.inputPlaceholder}
              disabled={loading}
            />
          )}
        </Field>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            {cfg.dismissLabel}
          </Button>
          <Button
            type="button"
            variant={cfg.confirmVariant || "default"}
            onClick={handleConfirm}
            disabled={loading || (cfg.required && !value)}
            className={cfg.confirmClass}
          >
            {loading ? cfg.confirmingLabel : cfg.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
