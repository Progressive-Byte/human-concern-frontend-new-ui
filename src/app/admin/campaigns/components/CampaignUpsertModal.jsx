"use client";

import { useEffect, useMemo, useState } from "react";
import { createAdminCampaign, getAdminCampaignById, getAdminCampaigns, updateAdminCampaign } from "@/services/admin";
import { useToast } from "./ToastProvider";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const CampaignUpsertModal = ({ open, mode, campaignId, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [goalAmount, setGoalAmount] = useState("");

  /**
   * Suggest possibly-duplicate campaigns while the admin types the name.
   * Warning only — it never blocks creation. All setState lives inside the timer callback.
   */
  const [similarCampaigns, setSimilarCampaigns] = useState([]);

  useEffect(() => {
    if (!open) return undefined;

    const term = String(name || "").trim();
    let alive = true;

    const timer = setTimeout(
      async () => {
        if (term.length < 4) {
          if (alive) setSimilarCampaigns([]);
          return;
        }

        try {
          const res = await getAdminCampaigns({ page: "1", limit: "5", q: term });
          if (!alive) return;

          const items = res?.data?.items || res?.data?.data?.items || res?.items || [];
          setSimilarCampaigns(
            (Array.isArray(items) ? items : [])
              .filter((c) => String(c?.id || c?._id || "") !== String(campaignId || ""))
              .map((c) => ({
                id: String(c?.id || c?._id || ""),
                name: String(c?.name || "Untitled campaign"),
                status: String(c?.status || ""),
              }))
              .filter((c) => c.id)
          );
        } catch {
          if (alive) setSimilarCampaigns([]);
        }
      },
      term.length < 4 ? 0 : 400
    );

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, name, campaignId]);

  const title = useMemo(() => (isEdit ? "Edit Campaign" : "Create Campaign"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Campaign"), [isEdit]);

  useEffect(() => {
    if (!open) return;

    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setSlug("");
      setDescription("");
      setGoalAmount("");
      return;
    }

    if (!campaignId) return;

    let alive = true;
    setFetching(true);
    (async () => {
      try {
        const res = await getAdminCampaignById(campaignId);
        if (!alive) return;
        const d = res?.data?.data || res?.data?.item || res?.data?.campaign || res?.data || {};
        setName(String(d?.name || ""));
        setSlug(String(d?.slug || ""));
        setDescription(String(d?.description || ""));
        setGoalAmount(
          d?.goalAmount === null || d?.goalAmount === undefined ? "" : String(d.goalAmount)
        );
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load campaign.");
      } finally {
        if (!alive) return;
        setFetching(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [open, isEdit, campaignId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const rawGoal = String(goalAmount || "").trim();
    let parsedGoal = null;
    if (rawGoal) {
      const amount = Number(rawGoal.replace(/,/g, ""));
      if (!Number.isFinite(amount) || amount <= 0) {
        setError("Campaign goal must be a positive amount.");
        return;
      }
      parsedGoal = amount;
    }

    const payload = {
      name: String(name || "").trim(),
      description: String(description || "").trim(),
      goalAmount: parsedGoal,
    };

    if (!payload.name) {
      setError("Name is required.");
      return;
    }

    if (isEdit) {
      const nextSlug = String(slug || "").trim();
      if (nextSlug) payload.slug = nextSlug;
    }

    setLoading(true);
    try {
      const res = isEdit ? await updateAdminCampaign(campaignId, payload) : await createAdminCampaign(payload);
      toast.success(isEdit ? "Campaign updated" : "Campaign created");
      onSuccess?.(res?.data || null);
      onClose?.();
    } catch (e2) {
      const msg = e2?.message || "Something went wrong.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update campaign container fields." : "Create a campaign container (draft)."}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {fetching ? (
          <div className="space-y-3">
            <Skeleton className="h-10 rounded-lg" />
            {isEdit ? <Skeleton className="h-10 rounded-lg" /> : null}
            <Skeleton className="h-28 rounded-lg" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="campaign-name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="campaign-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Campaign name"
              />
            </div>

            {similarCampaigns.length > 0 ? (
              <Alert className="border-amber-300 bg-amber-50">
                <AlertDescription className="space-y-2 text-amber-900">
                  <div className="font-semibold">
                    A similar campaign already exists: {similarCampaigns[0].name}
                  </div>
                  <p>
                    Review it first so you don&apos;t create a duplicate. This is only a suggestion — you
                    can still create this campaign.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {similarCampaigns.map((c) => (
                      <Button
                        key={c.id}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`/admin/campaigns/${encodeURIComponent(c.id)}`, "_blank", "noopener,noreferrer")}
                      >
                        {c.name}
                        {c.status ? <span className="text-xs font-medium text-amber-700">({c.status})</span> : null}
                      </Button>
                    ))}
                  </div>
                </AlertDescription>
              </Alert>
            ) : null}

            {isEdit ? (
              <div className="space-y-1.5">
                <Label htmlFor="campaign-slug">Slug</Label>
                <Input
                  id="campaign-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="campaign-slug"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="campaign-goal">
                Campaign Goal <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="campaign-goal"
                value={goalAmount}
                inputMode="decimal"
                onChange={(e) => setGoalAmount(e.target.value)}
                placeholder="e.g. 50000"
              />
              <p className="text-xs text-muted-foreground">
                The target for the whole campaign. Forms keep their own goals.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="campaign-description">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="campaign-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[120px] resize-none"
                placeholder="Describe this campaign container"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : primaryLabel}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
export default CampaignUpsertModal;
