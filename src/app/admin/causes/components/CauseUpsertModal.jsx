"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { createAdminCause, updateAdminCause } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";

const EmojiPicker = dynamic(() => import("emoji-picker-react").then((m) => m.default || m), { ssr: false });

function EmojiPickerField({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [pickerSize, setPickerSize] = useState({ width: 320, height: 360 });

  useEffect(() => {
    function updateSize() {
      if (typeof window === "undefined") return;
      const width = Math.max(240, Math.min(360, window.innerWidth - 48));
      const height = Math.max(260, Math.min(420, window.innerHeight - 220));
      setPickerSize({ width, height });
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-background text-lg">
          {value || "❤️"}
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger aria-label="Pick emoji" className={buttonVariants({ variant: "outline" })}>
            Choose
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={4}
            className="w-auto max-w-[calc(100vw-2rem)] overflow-hidden p-0"
          >
            <EmojiPicker
              width={pickerSize.width}
              height={pickerSize.height}
              theme="light"
              lazyLoadEmojis
              searchPlaceholder="Search emoji..."
              onEmojiClick={(emojiData) => {
                onChange?.(emojiData?.emoji || "");
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </div>

      <Input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="e.g. ❤️"
        className="min-w-0 flex-1"
      />
    </div>
  );
}

const CauseUpsertModal = ({ open, mode, cause, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [fundCode, setFundCode] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("❤️");
  const [zakatEligible, setZakatEligible] = useState(false);
  const [enabled, setEnabled] = useState(true);

  const title = useMemo(() => (isEdit ? "Edit Cause" : "Create Cause"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Cause"), [isEdit]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setFundCode("");
      setDescription("");
      setIcon("❤️");
      setZakatEligible(false);
      setEnabled(true);
      return;
    }

    setName(String(cause?.name || ""));
    setFundCode(String(cause?.fundCode || ""));
    setDescription(String(cause?.description || ""));
    setIcon(String(cause?.icon || "❤️"));
    setZakatEligible(Boolean(cause?.zakatEligible));
    setEnabled(Boolean(cause?.enabled));
  }, [open, isEdit, cause]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      name: String(name || "").trim(),
      fundCode: String(fundCode || "").trim(),
      description: String(description || "").trim(),
      iconEmoji: String(icon || "").trim() || "❤️",
      zakatEligible: Boolean(zakatEligible),
      enabled: Boolean(enabled),
    };

    if (!payload.name) {
      setError("Cause name is required.");
      return;
    }
    if (!payload.fundCode) {
      setError("Fund code is required.");
      return;
    }
    if (!payload.description) {
      setError("Description is required.");
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(cause?.id || "");
        if (!id) throw new Error("Missing cause id.");
        await updateAdminCause(id, payload);
        toast.success("Cause updated");
      } else {
        await createAdminCause(payload);
        toast.success("Cause created");
      }

      onSuccess?.();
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
            {isEdit
              ? "Update this cause's details."
              : "Add a new donation cause to the platform."}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cause-name">Cause name</Label>
            <Input
              id="cause-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Education Fund"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cause-code">Fund code</Label>
            <Input
              id="cause-code"
              value={fundCode}
              onChange={(e) => setFundCode(e.target.value)}
              placeholder="e.g. EDU-001"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cause-description">Description</Label>
            <Textarea
              id="cause-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[96px] resize-none"
              placeholder="Describe the cause..."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Icon (emoji)</Label>
            <EmojiPickerField value={icon} onChange={setIcon} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox id="zakat-eligible" checked={zakatEligible} onCheckedChange={setZakatEligible} />
              <Label htmlFor="zakat-eligible" className="font-medium">Zakat eligible</Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="cause-enabled" checked={enabled} onCheckedChange={setEnabled} />
              <Label htmlFor="cause-enabled" className="font-medium">Enabled</Label>
            </div>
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
      </DialogContent>
    </Dialog>
  );
}
export default CauseUpsertModal;
