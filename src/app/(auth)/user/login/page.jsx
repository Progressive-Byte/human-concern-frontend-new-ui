"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { GoogleIcon } from "@/components/common/SvgIcon";
import { validateLogin } from "@/components/common/FormInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const LoginPage = () => {
  const { login } = useAuth();
  const [redirectTo, setRedirectTo] = useState(null);
  const [justRegistered, setJustRegistered] = useState(false);

  const [values, setValues] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search || "");
      const raw = params.get("redirect");
      const next = typeof raw === "string" ? raw.trim() : "";
      if (next && next.startsWith("/")) setRedirectTo(next);
      if (params.get("registered") === "1") setJustRegistered(true);
    } catch {}
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validateLogin(next)[name] }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateLogin(values)[name] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    const errs = validateLogin(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoading(true);
    setServerError("");
    try {
      if (redirectTo && typeof window !== "undefined") {
        try {
          sessionStorage.setItem("hc_redirect_after_login", redirectTo);
        } catch {}
      }
      await login({ email: values.email, password: values.password }, { redirectTo });
    } catch (err) {
      setServerError(err.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const fieldError = (name) => (touched[name] ? errors[name] : undefined);

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold tracking-tight text-foreground">Nice to see you again</h1>

      {justRegistered && !serverError ? (
        <Alert className="mb-4 border-emerald-500/30 bg-emerald-500/10">
          <AlertDescription className="text-emerald-300">
            Account created. We&apos;ve sent a verification link to your email — please verify it before signing in. If you don&apos;t see it, check your spam folder.
          </AlertDescription>
        </Alert>
      ) : null}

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
            placeholder="you@example.com" value={values.email}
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

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Switch id="remember-me" checked={rememberMe} onCheckedChange={setRememberMe} />
            <Label htmlFor="remember-me" className="text-sm font-normal text-muted-foreground">
              Remember me
            </Label>
          </div>
          <Link href="/user/forgot-password" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? <Loader2 className="animate-spin" /> : null}
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Button type="button" variant="outline" className="w-full gap-2">
        {GoogleIcon}
        Or sign in with Google
      </Button>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/user/register" className="font-medium text-foreground hover:underline">
          Sign up now
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;
