"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";

// Step 1 picks the campaign, step 2 picks how much of the wizard the admin wants.
const FORM_KINDS = [
  {
    value: "simple",
    label: "Simple Form",
    description: "Name, one-time amounts, monthly amounts and purposes only. Quick to set up.",
  },
  {
    value: "complex",
    label: "Advanced Form",
    description: "Everything: goals and dates, causes, objectives, add-ons, media and more.",
  },
];

const CampaignPickerModal = ({ open, campaigns = [], loading, preselectedId = "", onClose, onSelect, onCreateCampaign }) => {
  const [step, setStep] = useState("campaign");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const rows = Array.isArray(campaigns) ? campaigns : [];

  useEffect(() => {
    if (!open) return;
    setStep("campaign");
    setQ("");
    setSelectedId(String(preselectedId || ""));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const next = String(preselectedId || "");
    if (!next) return;
    setSelectedId(next);
  }, [open, preselectedId]);

  /*
    Only a published campaign can carry a live form, so only those are offered here.
    A campaign made from the Create Campaign button is still a draft; it stays preselected so that
    flow can continue, and the note under the list says it must be published.
  */
  const publishedRows = useMemo(
    () => rows.filter((c) => String(c?.status || "") === "published"),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = String(q || "").trim().toLowerCase();
    if (!needle) return publishedRows;
    return publishedRows.filter((c) =>
      String(c?.name || c?.slug || "").toLowerCase().includes(needle),
    );
  }, [publishedRows, q]);

  const selectedCampaign = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((c) => String(c?.id || c?._id) === String(selectedId)) || null;
  }, [rows, selectedId]);

  const choosingKind = step === "kind";

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{choosingKind ? "Choose Form Type" : "Select Campaign"}</DialogTitle>
          {choosingKind && selectedCampaign ? (
            <DialogDescription>
              Campaign: <span className="font-semibold text-foreground">{selectedCampaign?.name}</span>
            </DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {choosingKind ? (
            <Button type="button" variant="outline" onClick={() => setStep("campaign")}>
              Back
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onCreateCampaign}>
              Create Campaign
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>

        {choosingKind ? (
          <div className="space-y-3">
            {FORM_KINDS.map((kind) => (
              <Button
                key={kind.value}
                type="button"
                variant="outline"
                onClick={() => onSelect?.(String(selectedId), kind.value)}
                className="h-auto w-full items-start justify-between gap-4 p-4 text-left"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground">{kind.label}</div>
                  <div className="mt-1 text-xs font-normal text-muted-foreground">{kind.description}</div>
                </div>
                <Badge variant="secondary" className="mt-0.5 shrink-0">Choose</Badge>
              </Button>
            ))}
          </div>
        ) : (
          <>
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search campaigns..."
            />

            <div className="max-h-[360px] overflow-y-auto rounded-lg border">
              {loading ? (
                <div className="space-y-2 p-4">
                  <Skeleton className="h-10 rounded-lg" />
                  <Skeleton className="h-10 rounded-lg" />
                  <Skeleton className="h-10 rounded-lg" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No published campaigns found
                </div>
              ) : (
                <div className="divide-y">
                  {filtered.map((c) => {
                    const id = c?.id || c?._id;
                    const isSelected = String(id) === String(selectedId);
                    return (
                      <Button
                        key={id || c?.slug || c?.name}
                        type="button"
                        variant={isSelected ? "secondary" : "ghost"}
                        onClick={() => setSelectedId(String(id))}
                        className="h-auto w-full items-start justify-between gap-4 rounded-none p-3 text-left"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-foreground">{c?.name || "—"}</div>
                          <div className="mt-1 truncate text-xs font-normal text-muted-foreground">{c?.slug ? `/${c.slug}` : id}</div>
                        </div>
                        <Badge variant={isSelected ? "default" : "secondary"} className="mt-0.5 shrink-0">
                          {isSelected ? "Selected" : "Select"}
                        </Badge>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedCampaign && String(selectedCampaign?.status || "") !== "published" ? (
              <Alert>
                <AlertDescription>
                  This campaign is a draft. Publish it before this form can go live.
                </AlertDescription>
              </Alert>
            ) : null}

            <DialogFooter className="items-center justify-between sm:justify-between">
              <div className="min-w-0 text-sm text-muted-foreground">
                {selectedCampaign ? (
                  <span className="text-foreground">
                    Selected: <span className="font-semibold">{selectedCampaign?.name}</span>
                  </span>
                ) : (
                  "Select a campaign to continue"
                )}
              </div>
              <Button type="button" disabled={!selectedId} onClick={() => setStep("kind")}>
                Next
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default CampaignPickerModal;
