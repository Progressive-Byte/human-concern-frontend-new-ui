"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import TwoFactorSetup from "@/components/auth/TwoFactorSetup";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { adminGetTwoFactorStatus, adminStartTwoFactorSetup } from "@/services/adminAuthService";
import { getTwoFactorCodeError } from "@/utils/twoFactorCode";

/** The signed-in admin's own authenticator app. `onStatus` tells the parent if an app is set up. */
const TwoFactorCard = ({ onStatus }) => {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [open, setOpen] = useState(false);
  const [setup, setSetup] = useState(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    adminGetTwoFactorStatus()
      .then((res) => {
        if (!alive) return;
        setLoadError("");
        setStatus(res.data);
        onStatus?.(Boolean(res.data?.configured));
      })
      .catch((err) => alive && setLoadError(err?.message || "Could not load your two-factor status."));
    return () => {
      alive = false;
    };
  }, [reloadKey, onStatus]);

  const configured = Boolean(status?.configured);

  function openDialog() {
    setSetup(null);
    setPassword("");
    setCode("");
    setError("");
    setOpen(true);
  }

  // Closing after the confirm step must still refresh the status.
  function closeDialog() {
    setOpen(false);
    setReloadKey((v) => v + 1);
  }

  async function handleStart(e) {
    e.preventDefault();
    const codeError = configured ? getTwoFactorCodeError(code, "any") : "";
    if (codeError) {
      setError(codeError);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await adminStartTwoFactorSetup({ password, ...(configured && { code }) });
      setSetup(res.data);
    } catch (err) {
      setError(err?.message || "Could not start the setup.");
    } finally {
      setLoading(false);
    }
  }

  let description = "Not set up yet.";
  if (loadError) description = loadError;
  else if (!status) description = "Loading…";
  else if (configured) description = `Set up. Backup codes left: ${status.backupCodesLeft}.`;

  return (
    <div className="flex items-center justify-between gap-6 border-b pb-5">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">Your authenticator app</div>
        <div className="mt-1 text-xs text-muted-foreground">{description}</div>
      </div>
      <Button type="button" variant="outline" disabled={!status} onClick={openDialog}>
        {configured ? "Change app" : "Set up"}
      </Button>

      <Dialog open={open} onOpenChange={(next) => { if (!next) closeDialog(); }}>
        <DialogContent className="max-h-[calc(100vh-32px)] overflow-y-auto sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{configured ? "Change your authenticator app" : "Set up your authenticator app"}</DialogTitle>
            <DialogDescription>
              {configured ? "Your old app and old backup codes will stop working." : "You will need your phone."}
            </DialogDescription>
          </DialogHeader>

          {setup ? (
            <TwoFactorSetup
              setup={setup}
              onDone={() => {
                toast.success("Authenticator app is set up");
                closeDialog();
              }}
            />
          ) : (
            <form onSubmit={handleStart} className="space-y-4">
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <Field>
                <FieldLabel htmlFor="two-factor-password">Your password</FieldLabel>
                <Input
                  id="two-factor-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              {configured ? (
                <Field>
                  <FieldLabel htmlFor="two-factor-current-code">Code from your current app, or a backup code</FieldLabel>
                  <Input
                    id="two-factor-current-code"
                    autoComplete="one-time-code"
                    maxLength={24}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </Field>
              ) : null}
              <Button type="submit" className="w-full" disabled={loading || !password || (configured && !code.trim())}>
                {loading ? "Checking…" : "Continue"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TwoFactorCard;
