"use client";

import { useEffect, useMemo, useState } from "react";
import { createAdminRole, updateAdminRole } from "@/services/admin";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import PermissionMatrix from "./PermissionMatrix";

function slugify(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const RoleUpsertModal = ({ open, mode, role, permissionGroups, onClose, onSuccess }) => {
  const toast = useToast();
  const isEdit = mode === "edit";
  const isSystemRole = Boolean(role?.isSystem);
  const readOnly = isEdit && isSystemRole;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [permissionKeys, setPermissionKeys] = useState([]);

  const title = useMemo(() => {
    if (readOnly) return "View System Role";
    return isEdit ? "Edit Role" : "Create Role";
  }, [isEdit, readOnly]);

  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create Role"), [isEdit]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setKey("");
      setPermissionKeys([]);
      return;
    }

    setName(String(role?.name || ""));
    setKey(String(role?.key || ""));
    setPermissionKeys(Array.isArray(role?.permissionKeys) ? [...role.permissionKeys] : []);
  }, [open, isEdit, role]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (readOnly) return;
    setError("");

    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      setError("Role name is required.");
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(role?.id || "");
        if (!id) throw new Error("Missing role id.");
        await updateAdminRole(id, { name: trimmedName, permissionKeys });
        toast.success("Role updated");
      } else {
        const payload = { name: trimmedName, permissionKeys };
        const derivedKey = slugify(key) || slugify(trimmedName);
        if (derivedKey) payload.key = derivedKey;
        await createAdminRole(payload);
        toast.success("Role created");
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
      <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[880px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Tick the permissions this role can access. Users get the combined permissions of all their roles.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {readOnly ? (
          <Alert className="border-amber-200 bg-amber-50 text-amber-800">
            <AlertDescription className="text-amber-800">
              System roles are managed automatically and cannot be changed.
            </AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="role-name">Role Name</FieldLabel>
              <Input
                id="role-name"
                value={name}
                disabled={readOnly}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Content Editor"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="role-key">Key</FieldLabel>
              <Input
                id="role-key"
                value={key}
                disabled={readOnly || isEdit}
                onChange={(e) => setKey(e.target.value)}
                placeholder="auto from name"
              />
              <p className="text-xs text-muted-foreground">Lowercase id used by the API. Fixed after creation.</p>
            </Field>
          </div>

          <div>
            <div className="mb-2 text-sm font-medium text-foreground">Permissions</div>
            <PermissionMatrix
              groups={permissionGroups}
              value={permissionKeys}
              onChange={setPermissionKeys}
              disabled={readOnly}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              {readOnly ? "Close" : "Cancel"}
            </Button>
            {!readOnly ? (
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : primaryLabel}
              </Button>
            ) : null}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RoleUpsertModal;
