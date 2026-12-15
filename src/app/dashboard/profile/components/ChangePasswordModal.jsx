"use client";

import { Loader2, Save } from "lucide-react";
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

function PasswordInput({ id, label, value, onChange, placeholder, disabled }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  );
}

export function ChangePasswordModal({ saving, error, success, form, onFormChange, onClose, onSave }) {
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Change Password</DialogTitle>
          <DialogDescription>Use a strong password you don&apos;t use elsewhere.</DialogDescription>
        </DialogHeader>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {success ? (
          <Alert className="border-emerald-200 bg-emerald-50 text-emerald-700">
            <AlertDescription className="text-emerald-700">{success}</AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-4">
          <PasswordInput
            id="current-password"
            label="Current Password"
            value={form.currentPassword}
            onChange={onFormChange("currentPassword")}
            placeholder="Current password"
            disabled={saving}
          />
          <PasswordInput
            id="new-password"
            label="New Password"
            value={form.newPassword}
            onChange={onFormChange("newPassword")}
            placeholder="New password"
            disabled={saving}
          />
          <PasswordInput
            id="confirm-password"
            label="Confirm New Password"
            value={form.confirmPassword}
            onChange={onFormChange("confirmPassword")}
            placeholder="Confirm new password"
            disabled={saving}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="bg-[#EA3335] text-white hover:bg-[#C52B2D]"
          >
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            {saving ? "Saving..." : "Update Password"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
