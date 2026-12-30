"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TwoFactorSetup from "@/components/auth/TwoFactorSetup";
import { adminVerifyTwoFactor } from "@/services/adminAuthService";
import { getTwoFactorCodeError } from "@/utils/twoFactorCode";

function CodeForm({ challengeToken, onDone }) {
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const codeError = getTwoFactorCodeError(code, useBackup ? "backup" : "app");
    if (codeError) {
      setError(codeError);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await adminVerifyTwoFactor({ challengeToken, code });
      onDone(res.data);
    } catch (err) {
      setError(err?.message || "The code did not work. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="two-factor-code">{useBackup ? "Backup code" : "6-digit code"}</Label>
        <Input
          key={useBackup ? "backup" : "app"}
          id="two-factor-code"
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode={useBackup ? "text" : "numeric"}
          autoComplete="one-time-code"
          maxLength={useBackup ? 24 : 7}
          placeholder={useBackup ? "ABCD-EFGH-IJKL-MNOP" : "123456"}
        />
      </div>

      <Button type="submit" className="w-full" disabled={loading || !code.trim()}>
        {loading ? "Checking…" : "Sign in"}
      </Button>

      <Button
        type="button"
        variant="link"
        className="w-full"
        onClick={() => {
          setUseBackup((v) => !v);
          setCode("");
          setError("");
        }}
      >
        {useBackup ? "Use my authenticator app" : "Lost your phone? Use a backup code"}
      </Button>
    </form>
  );
}

/** The second login step. The admin enters a code, or sets up an app the first time. */
const TwoFactorStep = ({ twoFactor, onDone, onBack }) => {
  const { setupRequired, setup, challengeToken } = twoFactor;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {setupRequired ? "Set up two-factor login" : "Enter your code"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {setupRequired
            ? "Your organization needs a second step to keep admin accounts safe."
            : "Open your authenticator app to see the code."}
        </p>
      </div>

      {setupRequired ? (
        <TwoFactorSetup setup={setup} challengeToken={challengeToken} onDone={onDone} />
      ) : (
        <CodeForm challengeToken={challengeToken} onDone={onDone} />
      )}

      <Button type="button" variant="link" className="mt-2 w-full text-muted-foreground" onClick={onBack}>
        Back to sign in
      </Button>
    </div>
  );
};

export default TwoFactorStep;
