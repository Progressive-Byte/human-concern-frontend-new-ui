"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminConfirmTwoFactorSetup } from "@/services/adminAuthService";
import { getTwoFactorCodeError } from "@/utils/twoFactorCode";

function BackupCodes({ codes, onDone }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">Save your backup codes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Use one of these if you lose your phone. Each code works once. You will not see them again.
        </p>
      </div>
      <ul className="m-0 grid list-none gap-1.5 rounded-lg border bg-muted/50 p-3 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <Button type="button" variant="outline" onClick={copy}>{copied ? "Copied" : "Copy codes"}</Button>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        I saved these codes in a safe place
      </label>
      <Button type="button" className="w-full" disabled={!saved} onClick={onDone}>Continue</Button>
    </div>
  );
}

/**
 * Scan the QR code, confirm with one code, then save the backup codes.
 * `setup` is the API answer of the start step. `challengeToken` is only used during login.
 */
const TwoFactorSetup = ({ setup, challengeToken, onDone }) => {
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // The QR code is drawn in the browser, so the secret is never sent to another site.
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(setup.otpauthUrl, { width: 200, margin: 1 })
      .then((url) => alive && setQr(url))
      .catch(() => alive && setError("We could not draw the QR code. Type the key into your app instead."));
    return () => {
      alive = false;
    };
  }, [setup.otpauthUrl]);

  async function handleSubmit(e) {
    e.preventDefault();
    const codeError = getTwoFactorCodeError(code, "app");
    if (codeError) {
      setError(codeError);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await adminConfirmTwoFactorSetup({ code, ...(challengeToken && { challengeToken }) });
      setResult(res.data);
    } catch (err) {
      setError(err?.message || "The code did not work. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (result) return <BackupCodes codes={result.backupCodes} onDone={() => onDone(result)} />;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        1. Open an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.
        <br />
        2. Scan this QR code.
        <br />
        3. Enter the 6-digit code from the app.
      </p>

      <div className="flex justify-center">
        {qr ? (
          <img src={qr} alt="QR code for your authenticator app" width={200} height={200} className="rounded-lg border bg-white" />
        ) : (
          <div className="size-[200px] rounded-lg border bg-muted" />
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Can&apos;t scan it? Type this key into the app:
        <span className="mt-1 block break-all font-mono text-foreground">{setup.secret}</span>
      </p>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="two-factor-setup-code">6-digit code</Label>
        <Input
          id="two-factor-setup-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          placeholder="123456"
        />
      </div>

      <Button type="submit" className="w-full" disabled={loading || !code.trim()}>
        {loading ? "Checking…" : "Confirm"}
      </Button>
    </form>
  );
};

export default TwoFactorSetup;
