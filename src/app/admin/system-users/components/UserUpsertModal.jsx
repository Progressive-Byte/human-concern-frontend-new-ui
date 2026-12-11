"use client";

import { useEffect, useMemo, useState } from "react";
import { createAdminSystemUser, updateAdminSystemUser } from "@/services/admin";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import { useAdminAuth } from "@/context/AdminAuthContext";
import AdminSelect from "@/app/admin/components/AdminSelect";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const UserUpsertModal = ({ open, mode, user, roles, onClose, onSuccess }) => {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("active");
  const [roleIds, setRoleIds] = useState([]);

  const isSelf = Boolean(isEdit && admin?.id && user?.id && String(admin.id) === String(user.id));
  const roleOptions = Array.isArray(roles) ? roles : [];

  const title = useMemo(() => (isEdit ? "Edit System User" : "Create System User"), [isEdit]);
  const primaryLabel = useMemo(() => (isEdit ? "Save Changes" : "Create User"), [isEdit]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setLoading(false);

    if (!isEdit) {
      setName("");
      setEmail("");
      setPassword("");
      setStatus("active");
      setRoleIds([]);
      return;
    }

    setName(String(user?.name || ""));
    setEmail(String(user?.email || ""));
    setPassword("");
    setStatus(String(user?.status || "active").toLowerCase() === "disabled" ? "disabled" : "active");
    setRoleIds(Array.isArray(user?.roles) ? user.roles.map((r) => String(r.id)).filter(Boolean) : []);
  }, [open, isEdit, user]);

  function toggleRole(id) {
    setRoleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = String(name || "").trim();
    const trimmedEmail = String(email || "").trim();

    if (!trimmedName) {
      setError("Name is required.");
      return;
    }
    if (!trimmedEmail) {
      setError("Email is required.");
      return;
    }
    if (!isEdit && String(password || "").length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        const id = String(user?.id || "");
        if (!id) throw new Error("Missing user id.");

        const payload = { name: trimmedName, email: trimmedEmail };
        // The backend rejects self role/status changes, so don't send them for your own row.
        if (!isSelf) {
          payload.roleIds = roleIds;
          payload.status = status;
        }
        await updateAdminSystemUser(id, payload);
        toast.success("User updated");
      } else {
        await createAdminSystemUser({
          name: trimmedName,
          email: trimmedEmail,
          password,
          roleIds,
          status,
        });
        toast.success("User created");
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
            Platform accounts are separate from donors. Assign roles to control access.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {isSelf ? (
          <Alert className="border-amber-200 bg-amber-50 text-amber-800">
            <AlertDescription className="text-amber-800">
              You cannot change your own roles or status.
            </AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <FieldLabel htmlFor="su-name">Name</FieldLabel>
            <Input
              id="su-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sarah Khan"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="su-email">Email</FieldLabel>
            <Input
              id="su-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.org"
            />
          </Field>

          {!isEdit ? (
            <Field>
              <FieldLabel htmlFor="su-password">Initial Password</FieldLabel>
              <Input
                id="su-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
              <p className="text-xs text-muted-foreground">
                Share this with the user; they can change it after signing in.
              </p>
            </Field>
          ) : null}

          <div>
            <div className="mb-2 text-sm font-medium text-foreground">Roles</div>
            {roleOptions.length === 0 ? (
              <div className="text-sm text-muted-foreground">No roles available.</div>
            ) : (
              <div className="max-h-[220px] space-y-2 overflow-y-auto rounded-lg border p-3">
                {roleOptions.map((role) => {
                  const roleId = String(role.id);
                  const checkboxId = `su-role-${roleId}`;
                  return (
                    <div key={role.id || role.key} className="flex items-center gap-2">
                      <Checkbox
                        id={checkboxId}
                        disabled={isSelf}
                        checked={roleIds.includes(roleId)}
                        onCheckedChange={() => toggleRole(roleId)}
                      />
                      <Label
                        htmlFor={checkboxId}
                        className={`font-medium ${isSelf ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}`}
                      >
                        {role.name || role.key}
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        {role.permissionKeys?.length || 0} permissions
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Field>
            <FieldLabel htmlFor="su-status">Status</FieldLabel>
            <AdminSelect
              id="su-status"
              value={status}
              onChange={setStatus}
              disabled={isSelf}
              options={[
                { value: "active", label: "Active" },
                { value: "disabled", label: "Disabled" },
              ]}
              className="w-full"
            />
          </Field>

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

export default UserUpsertModal;
