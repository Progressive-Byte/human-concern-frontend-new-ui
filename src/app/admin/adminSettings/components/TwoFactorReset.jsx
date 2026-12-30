"use client";

import { useState } from "react";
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
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminResetTwoFactorGroup } from "@/services/adminAuthService";

const GROUPS = [
  {
    key: "super-admins",
    title: "Reset super admins",
    description: "Removes the app and backup codes of every super admin, including yours.",
    done: "Two-factor login reset for super admins",
  },
  {
    key: "admins",
    title: "Reset admins",
    description: "Removes the app and backup codes of all other admins. Super admins keep theirs.",
    done: "Two-factor login reset for admins",
  },
];

/** Resets the authenticator apps of one group. Super admin only; the API checks too. */
const TwoFactorReset = ({ onReset }) => {
  const toast = useToast();
  const { admin } = useAdminAuth();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(GROUPS[0]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!admin?.roles?.includes("super-admin")) return null;

  function openDialog(next) {
    setGroup(next);
    setPassword("");
    setError("");
    setOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await adminResetTwoFactorGroup({ password, group: group.key });
      setOpen(false);
      toast.success(group.done);
      onReset?.();
    } catch (err) {
      setError(err?.message || "Could not reset two-factor login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 border-b pb-5">
      <div className="text-sm font-semibold text-foreground">Reset two-factor login</div>
      {GROUPS.map((item) => (
        <div key={item.key} className="flex items-center justify-between gap-6">
          <div className="min-w-0 text-xs text-muted-foreground">{item.description}</div>
          <Button type="button" variant="destructive" onClick={() => openDialog(item)}>{item.title}</Button>
        </div>
      ))}

      <Dialog open={open} onOpenChange={(next) => { if (!next && !loading) setOpen(false); }}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{group.title}?</DialogTitle>
            <DialogDescription>
              {group.description} If two-factor login is on, they set up a new app at their next sign-in. You cannot undo this.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
            <Field>
              <FieldLabel htmlFor="two-factor-reset-password">Your password</FieldLabel>
              <Input
                id="two-factor-reset-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={loading || !password}>
                {loading ? "Resetting…" : group.title}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TwoFactorReset;
