"use client";

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useWizardFormStatus } from "./WizardFormStatus";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const WizardFooterNav = ({
  onBack,
  onSave,
  onNext,
  backDisabled,
  hideBack = false,
  hideSave = false,
  saveDisabled,
  nextDisabled,
  saving,
  nextLabel = "Next",
  previewHref = "",
  previewDisabled,
  previewLabel = "Preview Donation Form",
  embedded = false,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const formStatus = useWizardFormStatus();
  const saveBlockedReason =
    formStatus === "published"
      ? "This form is published. Move it to Draft to save a draft."
      : formStatus === "archived"
        ? "This form is archived. Restore it before saving a draft."
        : "";
  const canPreview = Boolean(String(previewHref || "").trim());
  const previewIsDisabled = Boolean(previewDisabled ?? saving) || !canPreview;
  const saveIsDisabled = Boolean(saveDisabled || saving || saveBlockedReason);

  return (
    <div
      className={
        embedded
          ? "sticky bottom-0 z-30 rounded-xl border bg-card px-3 py-2 backdrop-blur"
          : "sticky bottom-0 z-30 -mx-3 border-t bg-background/95 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4 md:-mx-6 md:px-6 lg:mx-0 lg:px-4 lg:py-3"
      }
    >
      <div className={`flex items-center gap-2 ${hideBack ? "justify-end" : "justify-between"}`}>
        {hideBack ? null : (
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={backDisabled || saving}
          className="min-h-11 sm:min-h-9 sm:px-4"
        >
          Back
        </Button>
        )}

        <div className="relative flex items-center gap-2">
          {hideSave ? null : (
            <Button
              type="button"
              variant="outline"
              onClick={onSave}
              disabled={saveIsDisabled}
              title={saveBlockedReason || undefined}
              className="hidden sm:inline-flex sm:min-h-9"
            >
              {saving ? "Saving..." : "Save Draft"}
            </Button>
          )}

          {canPreview ? (
            <a
              href={previewHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={previewIsDisabled}
              tabIndex={previewIsDisabled ? -1 : 0}
              onClick={(e) => {
                if (previewIsDisabled) e.preventDefault();
              }}
              className={`${
                buttonVariants({ variant: "outline" })
              } hidden sm:inline-flex ${previewIsDisabled ? "pointer-events-none cursor-not-allowed opacity-50" : ""}`}
            >
              {previewLabel}
            </a>
          ) : null}

          {hideSave && !canPreview ? null : (
            <DropdownMenu open={moreOpen} onOpenChange={setMoreOpen}>
              <DropdownMenuTrigger
                aria-label="More actions"
                className={`${buttonVariants({ variant: "outline", size: "icon" })} sm:hidden`}
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {hideSave ? null : (
                  <DropdownMenuItem
                    disabled={saveIsDisabled}
                    title={saveBlockedReason || undefined}
                    onClick={() => {
                      if (saveIsDisabled) return;
                      setMoreOpen(false);
                      onSave?.();
                    }}
                  >
                    {saving ? "Saving..." : "Save Draft"}
                  </DropdownMenuItem>
                )}
                {canPreview ? (
                  <DropdownMenuItem
                    disabled={previewIsDisabled}
                    onClick={() => {
                      setMoreOpen(false);
                      if (previewIsDisabled) return;
                      window.open(previewHref, "_blank", "noopener,noreferrer");
                    }}
                  >
                    {previewLabel}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            type="button"
            onClick={onNext}
            disabled={nextDisabled || saving}
            className="min-h-11 sm:min-h-9 sm:px-4"
          >
            {saving ? "Saving..." : nextLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WizardFooterNav;
