"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/*
  The Save draft / Publish / Discard draft row plus its badges.
  Save draft is off until something changed, Discard is off when nothing is pending, and Publish
  always saves first so it publishes exactly what is on screen.
*/
const SimpleFormControls = ({
  isBusy,
  isDirty,
  hasDraft,
  publishedAt,
  message,
  messageTone = "ok",
  onSave,
  onPublish,
  onPreview,
  onDiscard,
}) => {
  return (
    <Card className="hc-animate-fade-up gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Status on the left, actions on the right, the same way the advanced form lays its bar out. */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {isDirty ? (
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">Unsaved changes</Badge>
          ) : null}
          {hasDraft && !isDirty ? (
            <Badge variant="secondary">Draft not published</Badge>
          ) : null}

          <span className="text-muted-foreground">
            {publishedAt
              ? `Live version last published ${new Date(publishedAt).toLocaleString()}`
              : "Nothing is live until you publish."}
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={onSave} disabled={isBusy || !isDirty}>
            Save draft
          </Button>

          <Button type="button" variant="outline" onClick={onPreview} disabled={isBusy}>
            Preview
          </Button>

          <Button type="button" onClick={onPublish} disabled={isBusy}>
            Publish
          </Button>

          <Button type="button" variant="ghost" onClick={onDiscard} disabled={isBusy || !hasDraft}>
            Discard draft
          </Button>
        </div>
      </div>

      {message ? (
        <p
          role="status"
          className={`rounded-lg px-4 py-3 text-[13px] ${
            messageTone === "bad"
              ? "border border-destructive/30 bg-destructive/10 text-destructive"
              : "bg-muted text-foreground"
          }`}
        >
          {message}
        </p>
      ) : null}
    </Card>
  );
}
export default SimpleFormControls;
