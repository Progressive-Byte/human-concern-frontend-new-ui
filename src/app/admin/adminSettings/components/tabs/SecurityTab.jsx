"use client";

import { useState } from "react";
import { Shield } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import TwoFactorCard from "../TwoFactorCard";
import TwoFactorReset from "../TwoFactorReset";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

const SecurityTab = ({ value, onChange, loading, saving, passwordForm, onChangePasswordForm, onSave }) => {
  const v = value || {};
  const sessionTimeoutMinutes = v.sessionTimeoutMinutes ?? "";
  const twoFactorEnabled = Boolean(v.twoFactorEnabled);
  const [appReady, setAppReady] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  const timeouts = [5, 10, 15, 30, 60, 120, 240, 480, 720, 1440];

  return (
    <SettingsSectionCard
      icon={<Shield className="size-5" />}
      title="Security Settings"
      subtitle="Configure security and authentication options"
    >
      <div className="space-y-6">
        {/* A new key loads the status again after a reset. */}
        <TwoFactorCard key={resetCount} onStatus={setAppReady} />

        <div className="flex items-center justify-between gap-6 border-b pb-5">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground">Two-factor login for all admins</div>
            <div className="mt-1 text-xs text-muted-foreground">
              {appReady || twoFactorEnabled
                ? "Every admin and super admin must enter a code from their phone app when they sign in."
                : "Set up your own authenticator app first. Then you can turn this on."}
            </div>
          </div>
          <Switch
            aria-label="Two-factor login for all admins"
            checked={twoFactorEnabled}
            disabled={loading || (!appReady && !twoFactorEnabled)}
            onCheckedChange={(next) => onChange?.((prev) => ({ ...(prev || {}), twoFactorEnabled: Boolean(next) }))}
          />
        </div>

        <TwoFactorReset onReset={() => setResetCount((n) => n + 1)} />

        <div className="flex flex-col gap-3 border-b pb-5 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground">Session Timeout</div>
            <div className="mt-1 text-xs text-muted-foreground">Automatically log out after inactivity</div>
          </div>
          <div className="w-full md:w-45">
            <AdminSelect
              value={sessionTimeoutMinutes === "" ? "" : String(sessionTimeoutMinutes)}
              onChange={(next) =>
                onChange?.((prev) => ({
                  ...(prev || {}),
                  sessionTimeoutMinutes: next === "" ? "" : Number(next),
                }))
              }
              disabled={loading}
              ariaLabel="Session timeout"
              options={[
                { value: "", label: "Select" },
                ...timeouts.map((m) => ({ value: String(m), label: `${m} minutes` })),
              ]}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <div className="text-sm font-semibold text-foreground">Change Password</div>
          <div className="mt-1 text-xs text-muted-foreground">Update your account password</div>

          <div className="mt-4 space-y-3">
            <Field>
              <FieldLabel htmlFor="security-current-password">Current Password</FieldLabel>
              <Input
                id="security-current-password"
                type="password"
                value={passwordForm?.currentPassword || ""}
                onChange={(e) => onChangePasswordForm?.((prev) => ({ ...(prev || {}), currentPassword: e.target.value }))}
                placeholder="Current password"
                disabled={loading}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="security-new-password">New Password</FieldLabel>
              <Input
                id="security-new-password"
                type="password"
                value={passwordForm?.newPassword || ""}
                onChange={(e) => onChangePasswordForm?.((prev) => ({ ...(prev || {}), newPassword: e.target.value }))}
                placeholder="New password"
                disabled={loading}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="security-confirm-password">Confirm New Password</FieldLabel>
              <Input
                id="security-confirm-password"
                type="password"
                value={passwordForm?.confirmNewPassword || ""}
                onChange={(e) =>
                  onChangePasswordForm?.((prev) => ({ ...(prev || {}), confirmNewPassword: e.target.value }))
                }
                placeholder="Confirm new password"
                disabled={loading}
              />
            </Field>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <Button onClick={onSave} disabled={saving || loading}>
          Save Changes
        </Button>
      </div>
    </SettingsSectionCard>
  );
}

export default SecurityTab;
