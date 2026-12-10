"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { createAdminCause, updateAdminCause } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";

const EmojiPicker = dynamic(() => import("emoji-picker-react").then((m) => m.default || m), { ssr: false });

function EmojiPickerField({ value, onChange }) {
  const wrapRef = useRef(null);
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState("down");
  const [pickerHeight, setPickerHeight] = useState(420);
  const [pickerPos, setPickerPos] = useState({ left: 16, top: 16 });
  const [portalNode, setPortalNode] = useState(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    setPortalNode(document.body);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDocDown(e) {
      const el = wrapRef.current;
      const pop = popoverRef.current;
      if (el && el.contains(e.target)) return;
      if (pop && pop.contains(e.target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function recalcPosition(nextPlacement, nextHeight) {
    const rect = wrapRef.current?.getBoundingClientRect?.();
    if (!rect) return;

    const width = 360;
    const gap = 12;
    const margin = 16;

    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.min(Math.max(rect.left, margin), maxLeft);

    const top =
      nextPlacement === "up"
        ? Math.max(margin, Math.floor(rect.top - nextHeight - gap))
        : Math.min(Math.floor(rect.bottom + gap), Math.max(margin, window.innerHeight - nextHeight - margin));

    setPickerPos({ left, top });
  }

  useEffect(() => {
    if (!open) return;
    function onResizeOrScroll() {
      recalcPosition(placement, pickerHeight);
    }
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);
    return () => {
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open, placement, pickerHeight]);

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-background text-lg">
          {value || "❤️"}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const nextOpen = !open;
            if (nextOpen) {
              const rect = wrapRef.current?.getBoundingClientRect?.();
              if (rect) {
                const margin = 16;
                const maxPickerHeight = 420;
                const minPickerHeight = 260;
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                const preferUp = spaceBelow < maxPickerHeight && spaceAbove > spaceBelow;
                const nextPlacement = preferUp ? "up" : "down";
                const available = Math.max(0, (preferUp ? spaceAbove : spaceBelow) - margin);
                const nextHeight = Math.max(minPickerHeight, Math.min(maxPickerHeight, Math.floor(available)));
                setPlacement(nextPlacement);
                setPickerHeight(nextHeight);
                recalcPosition(nextPlacement, nextHeight);
              } else {
                setPlacement("down");
                setPickerHeight(420);
                setPickerPos({ left: 16, top: 16 });
              }
            }
            setOpen(nextOpen);
          }}
          aria-label="Pick emoji"
        >
          Choose
        </Button>
        <Input
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="e.g. ❤️"
          className="min-w-0 flex-1"
        />
      </div>

      {open && portalNode
        ? createPortal(
            <div
              ref={popoverRef}
              className="hc-animate-dropdown fixed z-[95] w-[360px] max-w-[calc(100vw-32px)] overflow-hidden rounded-xl border bg-popover shadow-md"
              style={{ left: pickerPos.left, top: pickerPos.top }}
            >
              <EmojiPicker
                width={360}
                height={pickerHeight}
                theme="light"
                lazyLoadEmojis
                searchPlaceholder="Search emoji..."
                onEmojiClick={(emojiData) => {
                  onChange?.(emojiData?.emoji || "");
                  setOpen(false);
                }}
              />
            </div>,
            portalNode
          )
        : null}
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

  const title = useMemo(() => (isEdit ? "Edit Cause" : "Create New Cause"), [isEdit]);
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
      setError("Cause code is required.");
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
          <DialogDescription>Add a new donation cause to the platform.</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cause-name">Cause Name</Label>
            <Input
              id="cause-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Education Fund"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cause-code">Cause Code</Label>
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
              <Label htmlFor="zakat-eligible" className="font-medium">Zakat Eligible</Label>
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
