"use client";

import { useEffect, useMemo, useState } from "react";
import { createAdminDesignation, updateAdminDesignation } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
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

const DesignationUpsertModal = ({ open, mode, designation, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const title = useMemo(() => (isEdit ? "Edit Designation" : "Create Designation"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Designation"), [isEdit]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setCode("");
      return;
    }

    setName(String(designation?.name || ""));
    setCode(String(designation?.code || ""));
  }, [open, isEdit, designation]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      name: String(name || "").trim(),
      code: String(code || "").trim(),
    };

    if (!payload.name) {
      setError("Designation name is required.");
      return;
    }
    if (!payload.code) {
      setError("Designation code is required.");
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(designation?.id || "");
        if (!id) throw new Error("Missing designation id.");
        await updateAdminDesignation(id, payload);
        toast.success("Designation updated");
      } else {
        await createAdminDesignation(payload);
        toast.success("Designation created");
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
              ? "Update this designation's name or code."
              : "Designation codes are used to tag donations for reporting."}
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="designation-name">Designation name</Label>
            <Input
              id="designation-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AF - Afghanistan"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="designation-code">Designation code</Label>
            <Input
              id="designation-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. 100"
            />
            {isEdit ? (
              <p className="text-xs text-muted-foreground">
                Changing an existing code can affect reports and future allocations.
              </p>
            ) : null}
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
};
export default DesignationUpsertModal;
