"use client";

import { useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/*
  The Preview / Publish / Discard draft row plus its badges.
  Changes save automatically, so there is no Save draft button. Publish always saves first so it
  publishes exactly what is on screen.
*/
const SimpleFormControls = ({
  isBusy,
  isDirty,
  hasDraft,
  publishedAt,
  message,
  messageTone = "ok",
  saveState = "idle",
  onPublish,
  onPreview,
  onDiscard,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  async function handleDiscardConfirm() {
    if (isBusy) return;
    await onDiscard?.();
    setConfirmDiscardOpen(false);
  }

  const discardDescription = publishedAt
    ? "This will remove all your unpublished changes and restore the last live version of this form. This cannot be undone."
    : "This will remove all your unpublished changes for this form. This cannot be undone.";

  return (
    <Card className=" gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {saveState === "saving" ? (
            <Badge variant="outline">Saving…</Badge>
          ) : saveState === "error" ? (
            <Badge variant="destructive">Not saved</Badge>
          ) : isDirty ? (
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">Unsaved changes</Badge>
          ) : null}
          {hasDraft && !isDirty ? <Badge variant="secondary">Draft not published</Badge> : null}

          <span className="text-muted-foreground">
            {publishedAt
              ? `Live version last published ${new Date(publishedAt).toLocaleString()}`
              : "Nothing is live until you publish."}
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={onPreview} disabled={isBusy}>
            Preview
          </Button>

          <Button type="button" onClick={onPublish} disabled={isBusy}>
            Publish
          </Button>

          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              aria-label="More actions"
              disabled={isBusy}
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                disabled={isBusy || !hasDraft}
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmDiscardOpen(true);
                }}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" />
                Discard draft
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {message ? (
        <p
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${
            messageTone === "bad"
              ? "border border-destructive/30 bg-destructive/10 text-destructive"
              : "bg-muted text-foreground"
          }`}
        >
          {message}
        </p>
      ) : null}

      <ConfirmDialog
        open={confirmDiscardOpen}
        title="Discard draft?"
        description={discardDescription}
        confirmText="Discard draft"
        cancelText="Cancel"
        loading={isBusy}
        onConfirm={handleDiscardConfirm}
        onClose={() => {
          if (!isBusy) setConfirmDiscardOpen(false);
        }}
      />
    </Card>
  );
};
export default SimpleFormControls;
