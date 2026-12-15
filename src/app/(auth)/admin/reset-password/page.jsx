"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { adminResetPassword } from "@/services/adminAuthService";
import { getPasswordStrength } from "@/components/common/FormInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function validate(values) {
  const errors = {};
  if (!values.newPassword) errors.newPassword = "Password is required";
  else if (values.newPassword.length < 8)
    errors.newPassword = "Password must be at least 8 characters";
  if (!values.confirmPassword) errors.confirmPassword = "Please confirm your password";
  else if (values.confirmPassword !== values.newPassword)
    errors.confirmPassword = "Passwords do not match";
  return errors;
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [values, setValues] = useState({ newPassword: "", confirmPassword: "" });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const strength = getPasswordStrength(values.newPassword);

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validate(next)[name] }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(values)[name] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ newPassword: true, confirmPassword: true });
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoading(true);
    setServerError("");
    try {
      await adminResetPassword({ token, newPassword: values.newPassword });
      setSuccess(true);
    } catch (err) {
      setServerError(err.message || "Reset failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const fieldError = (name) => (touched[name] ? errors[name] : undefined);

  if (!token) {
    return (
      <div className="space-y-4 py-4 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Invalid link</h1>
        <p className="text-sm text-muted-foreground">This password reset link is invalid or has expired.</p>
        <Link href="/admin/forgot-password" className="inline-block text-sm font-medium text-foreground hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-4 py-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Password updated</h1>
        <p className="text-sm text-muted-foreground">Your admin password has been reset successfully.</p>
        <Link href="/admin/login" className="inline-block text-sm font-medium text-foreground hover:underline">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Set new password</h1>
        <p className="mt-1 text-sm text-muted-foreground">Choose a strong password for your admin account.</p>
      </div>

      {serverError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="newPassword">New password</Label>
          <div className="relative">
            <Input
              id="newPassword" name="newPassword"
              type={showPassword ? "text" : "password"} autoComplete="new-password"
              placeholder="Min. 8 characters" value={values.newPassword}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("newPassword") ? true : undefined}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {fieldError("newPassword") ? <p className="text-sm text-destructive">{fieldError("newPassword")}</p> : null}

          {values.newPassword.length > 0 ? (
            <div className="mt-1">
              <div className="flex h-1 gap-1">
                {[1, 2, 3, 4].map((seg) => (
                  <div
                    key={seg}
                    className={`flex-1 rounded-full transition-all duration-300 ${
                      strength.score >= seg ? strength.color : "bg-muted"
                    }`}
                  />
                ))}
              </div>
              {strength.label ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Strength:{" "}
                  <span
                    className={
                      strength.score <= 1
                        ? "text-red-500"
                        : strength.score <= 2
                          ? "text-orange-500"
                          : strength.score <= 3
                            ? "text-yellow-600"
                            : "text-emerald-600"
                    }
                  >
                    {strength.label}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <div className="relative">
            <Input
              id="confirmPassword" name="confirmPassword"
              type={showConfirm ? "text" : "password"} autoComplete="new-password"
              placeholder="Re-enter your password" value={values.confirmPassword}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("confirmPassword") ? true : undefined}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {fieldError("confirmPassword") ? <p className="text-sm text-destructive">{fieldError("confirmPassword")}</p> : null}
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="animate-spin" /> : null}
          {isLoading ? "Updating…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}

export default function AdminResetPasswordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
