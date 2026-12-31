"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createAdminSimpleForm } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import PurposePicker from "../simple/components/PurposePicker";
import FieldError from "./FieldError";
import SimilarFormsNotice from "./SimilarFormsNotice";
import { SettingsGroup } from "./builder/SettingsBlocks";
import {
  buildSimpleQuickStartPayload,
  readCreatedSimpleFormId,
  validateSimpleQuickStartForm,
} from "../utils/simpleFormQuickStart";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SimpleFormQuickStartModal = ({ open = false, campaignId = "", onClose }) => {
  const router = useRouter();
  const toast = useToast();

  const [displayName, setDisplayName] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [causeIds, setCauseIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [topError, setTopError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDisplayName("");
    setGoalAmount("");
    setCauseIds([]);
    setSubmitting(false);
    setShowValidation(false);
    setTopError("");
  }, [open, campaignId]);

  const quickValues = { displayName, goalAmount, causeIds };
  const liveErrors = showValidation ? validateSimpleQuickStartForm(quickValues) : {};

  function handleCauseIdsChange(next) {
    const list = Array.isArray(next) ? next : [];
    if (list.length > 10) {
      toast.error("Select no more than 10 purposes.");
      return;
    }
    setCauseIds(list);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setShowValidation(true);
    setTopError("");
    if (Object.keys(validateSimpleQuickStartForm(quickValues)).length) {
      toast.error("Check the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAdminSimpleForm(
        campaignId,
        buildSimpleQuickStartPayload({ displayName, causeIds, goalAmount })
      );
      const formId = readCreatedSimpleFormId(res);
      if (!formId) throw new Error("The draft was created but its ID was not returned.");

      toast.success("Draft created");
      onClose?.();
      const params = new URLSearchParams();
      params.set("campaignId", campaignId);
      params.set("formId", formId);
      router.push(`/admin/forms/simple/new?${params.toString()}`);
    } catch (e) {
      const msg = getFormErrorMessage(e, "We couldn’t create the draft. Please try again.");
      setTopError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || submitting) return;
        onClose?.();
      }}
    >
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Create Simple Form</DialogTitle>
          <DialogDescription>
            Fill the required details. The draft is created, then the rest is edited inside the simple form editor.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="max-h-[62dvh] space-y-6 overflow-y-auto pr-1">
            {topError ? (
              <Alert variant="destructive">
                <AlertDescription>{topError}</AlertDescription>
              </Alert>
            ) : null}

            <SettingsGroup className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="simple-quick-name">
                  Form Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="simple-quick-name"
                  value={displayName}
                  maxLength={80}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. General Donation"
                  disabled={submitting}
                />
                <FieldError message={liveErrors.displayName} />
                <SimilarFormsNotice name={displayName} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="simple-quick-goal">Form Goal (optional)</Label>
                <div className="flex max-w-[260px] items-center gap-1 rounded-lg border bg-background px-3">
                  <span className="text-xs font-semibold text-muted-foreground">USD</span>
                  <Input
                    id="simple-quick-goal"
                    value={goalAmount}
                    inputMode="decimal"
                    onChange={(e) => setGoalAmount(e.target.value.replace(/[^\d.,]/g, ""))}
                    placeholder="e.g. 10000"
                    disabled={submitting}
                    className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />
                </div>
                <FieldError message={liveErrors.goalAmount} />
              </div>
            </SettingsGroup>

            <SettingsGroup
              title={
                <>
                  Donation Purposes <span className="text-destructive">*</span>
                </>
              }
              description="These come from your Funds list."
            >
              <PurposePicker
                selectedIds={causeIds}
                onChange={handleCauseIdsChange}
                disabled={submitting}
              />
              <FieldError message={liveErrors.causeIds} />
            </SettingsGroup>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SimpleFormQuickStartModal;
