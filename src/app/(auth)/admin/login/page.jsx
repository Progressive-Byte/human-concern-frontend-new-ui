"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminStartTwoFactorSetup } from "@/services/adminAuthService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TwoFactorStep from "./TwoFactorStep";

function validate(values) {
  const errors = {};
  if (!values.email) errors.email = "Email address is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    errors.email = "Enter a valid email address";
  if (!values.password) errors.password = "Password is required";
  else if (values.password.length < 8)
    errors.password = "Password must be at least 8 characters";
  return errors;
}

const AdminLoginPage = () => {
  const { login, completeLogin } = useAdminAuth();

  const [values, setValues] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [twoFactor, setTwoFactor] = useState(null);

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
    setTouched({ email: true, password: true });
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoading(true);
    setServerError("");
    try {
      const res = await login({ email: values.email, password: values.password });
      const step = res.data.twoFactor;
      if (!step) return;
      // First time: get the QR code before the next screen opens.
      const setup = step.setupRequired
        ? (await adminStartTwoFactorSetup({ challengeToken: step.challengeToken })).data
        : null;
      setTwoFactor({ ...step, setup });
    } catch (err) {
      setServerError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setIsLoading(false);
    }
  }

  const fieldError = (name) => (touched[name] ? errors[name] : undefined);

  if (twoFactor) {
    return (
      <TwoFactorStep
        twoFactor={twoFactor}
        onDone={completeLogin}
        onBack={() => {
          setTwoFactor(null);
          setValues((prev) => ({ ...prev, password: "" }));
          setTouched({});
        }}
      />
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Access the administration panel.</p>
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
            placeholder="admin@example.com" value={values.email}
            onChange={handleChange} onBlur={handleBlur}
            aria-invalid={fieldError("email") ? true : undefined}
          />
          {fieldError("email") ? <p className="text-sm text-destructive">{fieldError("email")}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password" name="password"
              type={showPassword ? "text" : "password"} autoComplete="current-password"
              placeholder="••••••••" value={values.password}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("password") ? true : undefined}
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
          {fieldError("password") ? <p className="text-sm text-destructive">{fieldError("password")}</p> : null}
        </div>

        <div className="flex justify-end">
          <Link href="/admin/forgot-password" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? <Loader2 className="animate-spin" /> : null}
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
};

export default AdminLoginPage;
