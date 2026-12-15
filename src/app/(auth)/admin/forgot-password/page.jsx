"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { adminRequestPasswordReset } from "@/services/adminAuthService";
import { validateEmail } from "@/utils/validateEmail";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const AdminForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  function handleChange(e) {
    setEmail(e.target.value);
    if (touched) setError(validateEmail(e.target.value));
  }

  function handleBlur() {
    setTouched(true);
    setError(validateEmail(email));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    const err = validateEmail(email);
    setError(err);
    if (err) return;

    setIsLoading(true);
    setServerError("");
    try {
      await adminRequestPasswordReset({ email: email.trim() });
      setSuccess(true);
    } catch (err) {
      setServerError(err.message || "Request failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (success) {
    return (
      <div className="space-y-4 py-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          If an admin account exists for <span className="font-medium text-foreground">{email}</span>, we&apos;ve sent a reset link.
        </p>
        <Link href="/admin/login" className="inline-block text-sm font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Forgot password?</h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter your admin email and we&apos;ll send a reset link.</p>
      </div>

      {serverError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email" name="email" type="email" autoComplete="email"
            placeholder="admin@example.com" value={email}
            onChange={handleChange} onBlur={handleBlur}
            aria-invalid={touched && error ? true : undefined}
          />
          {touched && error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="animate-spin" /> : null}
          {isLoading ? "Sending…" : "Send reset link"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        <Link href="/admin/login" className="font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
};

export default AdminForgotPasswordPage;
