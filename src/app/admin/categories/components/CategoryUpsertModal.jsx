"use client";

import { useEffect, useMemo, useState } from "react";
import { createAdminCategory, updateAdminCategory } from "@/services/admin";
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

const CategoryUpsertModal = ({ open, mode, category, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [archived, setArchived] = useState(false);

  const title = useMemo(() => (isEdit ? "Edit Category" : "Create New Category"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Category"), [isEdit]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setArchived(false);
      return;
    }

    setName(String(category?.name || ""));
    setArchived(String(category?.status || "").toLowerCase() === "archived");
  }, [open, isEdit, category]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      name: String(name || "").trim(),
    };

    if (!payload.name) {
      setError("Category name is required.");
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(category?.id || "");
        if (!id) throw new Error("Missing category id.");
        const updatePayload = {
          ...payload,
          status: archived ? "archived" : "active",
        };
        await updateAdminCategory(id, updatePayload);
        toast.success("Category updated");
      } else {
        await createAdminCategory(payload);
        toast.success("Category created");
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
          <DialogDescription>Add a category used for grouping donations and forms.</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Category Name</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ramadan"
            />
          </div>

          {isEdit ? (
            <div className="flex items-center gap-2">
              <Checkbox id="category-archived" checked={archived} onCheckedChange={setArchived} />
              <Label htmlFor="category-archived" className="font-medium">Archived</Label>
            </div>
          ) : null}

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
export default CategoryUpsertModal;
