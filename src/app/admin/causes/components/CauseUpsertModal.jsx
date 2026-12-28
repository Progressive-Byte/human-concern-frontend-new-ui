"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown } from "lucide-react";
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
      const height = Math.max(260, Math.min(420, window.innerHeight - 260));
      setPickerSize({ width, height });
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="Choose icon"
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "h-9 w-full justify-between gap-2 px-3 font-normal",
        })}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-lg leading-none">{value || "❤️"}</span>
          <span className="truncate text-sm text-muted-foreground">Choose icon</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        className="w-auto max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl p-0"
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

  const title = useMemo(() => (isEdit ? "Edit Fund" : "Create Fund"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Fund"), [isEdit]);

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
      setError("Fund name is required.");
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
        if (!id) throw new Error("Missing fund id.");
        await updateAdminCause(id, payload);
        toast.success("Fund updated");
      } else {
        await createAdminCause(payload);
        toast.success("Fund created");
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
              ? "Update this fund's details."
              : "Add a new donation fund to the platform."}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div className="space-y-1.5">
              <Label htmlFor="cause-name">Fund name <span className="text-destructive">*</span></Label>
              <Input
                id="cause-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Education Fund"
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Icon</Label>
              <EmojiPickerField value={icon} onChange={setIcon} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cause-code">Fund code <span className="text-destructive">*</span></Label>
            <Input
              id="cause-code"
              value={fundCode}
              onChange={(e) => setFundCode(e.target.value)}
              placeholder="e.g. EDU-001"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cause-description">Description <span className="text-destructive">*</span></Label>
            <Textarea
              id="cause-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[96px] resize-none"
              placeholder="Describe the fund..."
            />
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
