"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createAdminSimpleForm } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { getFormErrorMessage } from "@/utils/formValidationMessages";
import PurposePicker from "../simple/components/PurposePicker";
import FieldError from "./FieldError";
import { SettingsGroup } from "./builder/SettingsBlocks";
import {
  buildSimpleQuickStartPayload,
  readCreatedSimpleFormId,
  toSimpleAmountInput,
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
  const [amount, setAmount] = useState("");
  const [causeIds, setCauseIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [topError, setTopError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDisplayName("");
    setAmount("");
    setCauseIds([]);
    setSubmitting(false);
    setShowValidation(false);
    setTopError("");
  }, [open, campaignId]);

  const quickValues = { displayName, amount, causeIds };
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
        buildSimpleQuickStartPayload({ displayName, amount, causeIds })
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

            <SettingsGroup title="Basics">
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
              </div>
            </SettingsGroup>

            <SettingsGroup
              title={
                <>
                  One-time Amount <span className="text-destructive">*</span>
                </>
              }
              description="The amount the form starts on. You can add more amounts later."
            >
              <div className="max-w-[260px] space-y-1.5">
                <Label htmlFor="simple-quick-amount">Amount (USD)</Label>
                <Input
                  id="simple-quick-amount"
                  value={amount}
                  inputMode="decimal"
                  onChange={(e) => setAmount(toSimpleAmountInput(e.target.value))}
                  placeholder="e.g. 50"
                  disabled={submitting}
                />
                <FieldError message={liveErrors.amount} />
              </div>
            </SettingsGroup>

            <SettingsGroup
              title={
                <>
                  Donation Purposes <span className="text-destructive">*</span>
                </>
              }
              description="These come from your Causes list."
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
