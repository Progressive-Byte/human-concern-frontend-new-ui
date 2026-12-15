"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getPasswordStrength } from "@/components/common/FormInput";
import { validateRegister } from "@/utils/validateRegister";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL = {
  organization: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const RegisterPage = () => {
  const { register } = useAuth();

  const [values, setValues] = useState(INITIAL);
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const strength = getPasswordStrength(values.password);

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name]) setErrors((prev) => ({ ...prev, [name]: validateRegister(next)[name] }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateRegister(values)[name] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const allTouched = Object.keys(INITIAL).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);
    const errs = validateRegister(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoading(true);
    setServerError("");
    try {
      await register({
        ...(values.organization.trim() && { organization: values.organization.trim() }),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    } catch (err) {
      setServerError(err.message || "Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const fieldError = (name) => (touched[name] ? errors[name] : undefined);

  return (
    <div>
      <h1 className="mb-6 text-xl font-semibold tracking-tight text-foreground">Create an account</h1>

      {serverError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="organization">Organization (optional)</Label>
          <Input
            id="organization" name="organization" type="text"
            autoComplete="organization" placeholder="Your organization or company"
            value={values.organization} onChange={handleChange} onBlur={handleBlur}
            aria-invalid={fieldError("organization") ? true : undefined}
          />
          {fieldError("organization") ? <p className="text-sm text-destructive">{fieldError("organization")}</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName" name="firstName" type="text" autoComplete="given-name"
              placeholder="John" value={values.firstName} onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("firstName") ? true : undefined}
            />
            {fieldError("firstName") ? <p className="text-sm text-destructive">{fieldError("firstName")}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName">Last name</Label>
            <Input
              id="lastName" name="lastName" type="text" autoComplete="family-name"
              placeholder="Doe" value={values.lastName} onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("lastName") ? true : undefined}
            />
            {fieldError("lastName") ? <p className="text-sm text-destructive">{fieldError("lastName")}</p> : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email" name="email" type="email" autoComplete="email"
            placeholder="you@example.com" value={values.email} onChange={handleChange} onBlur={handleBlur}
            aria-invalid={fieldError("email") ? true : undefined}
          />
          {fieldError("email") ? <p className="text-sm text-destructive">{fieldError("email")}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password" name="password"
              type={showPassword ? "text" : "password"} autoComplete="new-password"
              placeholder="Min. 8 characters" value={values.password}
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

          {values.password.length > 0 ? (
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
                        ? "text-red-400"
                        : strength.score <= 2
                          ? "text-orange-400"
                          : strength.score <= 3
                            ? "text-yellow-400"
                            : "text-emerald-400"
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
              type={showConfirmPassword ? "text" : "password"} autoComplete="new-password"
              placeholder="Re-enter your password" value={values.confirmPassword}
              onChange={handleChange} onBlur={handleBlur}
              aria-invalid={fieldError("confirmPassword") ? true : undefined}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {fieldError("confirmPassword") ? <p className="text-sm text-destructive">{fieldError("confirmPassword")}</p> : null}
        </div>

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? <Loader2 className="animate-spin" /> : null}
          {isLoading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/user/login" className="font-medium text-foreground hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
