"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { apiBase } from "@/utils/constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";

function getErrorMessage(err) {
  if (!err) return "Something went wrong. Please try again.";
  if (typeof err === "string") return err;
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

async function verifyEmailToken({ token }) {
  const url = `${apiBase}auth/verify-email?token=${encodeURIComponent(token)}`;
  const res = await fetch(url, { method: "GET" });

  if (!res.ok) {
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const body = await res.json().catch(() => ({}));
      const msg = body?.message || body?.error || body?.data?.message;
      throw new Error(typeof msg === "string" && msg.trim() ? msg : `Verification failed (${res.status}).`);
    }
    const text = await res.text().catch(() => "");
    throw new Error(text?.trim() ? text : `Verification failed (${res.status}).`);
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return res.json().catch(() => ({}));
  }
  return res.text().catch(() => "");
}

const VerifyEmailClient = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = useMemo(() => String(searchParams.get("token") || "").trim(), [searchParams]);
  const [status, setStatus] = useState(token ? "loading" : "error");
  const [message, setMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const inFlightRef = useRef(false);
  const timerRef = useRef(null);
  const intervalRef = useRef(null);

  const cleanupTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const startRedirectCountdown = () => {
    cleanupTimers();
    setSecondsLeft(3);

    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);

    timerRef.current = setTimeout(() => {
      router.replace("/user/login");
    }, 7000);
  };

  const runVerify = async () => {
    if (!token) {
      setStatus("error");
      setMessage("Invalid verification link. Missing token.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    cleanupTimers();
    setStatus("loading");
    setMessage("");

    try {
      await verifyEmailToken({ token });
      setStatus("success");
      setMessage("Your email has been verified successfully.");
      startRedirectCountdown();
    } catch (err) {
      setStatus("error");
      setMessage(getErrorMessage(err));
    } finally {
      inFlightRef.current = false;
    }
  };

  useEffect(() => {
    setStatus(token ? "loading" : "error");
    setMessage(token ? "" : "Invalid verification link. Missing token.");
    runVerify();
    return () => cleanupTimers();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Verify your email</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {status === "loading"
            ? "Confirming your email address…"
            : status === "success"
              ? "You can now sign in to your account."
              : "We couldn’t verify your email address."}
        </p>
      </div>

      {status === "loading" ? (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>Verifying…</span>
        </div>
      ) : null}

      {status === "success" ? (
        <Alert className="border-emerald-200 bg-emerald-50">
          <CheckCircle2 className="text-emerald-600" />
          <AlertDescription className="text-emerald-700">
            <p>{message}</p>
            <p className="mt-2">
              Redirecting to sign in{secondsLeft > 0 ? ` in ${secondsLeft}s` : ""}…
            </p>
          </AlertDescription>
          <div className="col-start-2 mt-4 flex flex-wrap gap-3">
            <Button type="button" size="sm" onClick={() => router.replace("/user/login")}>
              Continue to Sign In
            </Button>
            <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Back to Home
            </Link>
          </div>
        </Alert>
      ) : null}

      {status === "error" ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>
            <p>{message || "Verification failed."}</p>
            <p className="mt-2">If this link has expired, request a new one or sign in and try again.</p>
          </AlertDescription>
          <div className="col-start-2 mt-4 flex flex-wrap gap-3">
            <Button type="button" size="sm" onClick={runVerify}>
              Try Again
            </Button>
            <Link href="/user/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Go to Sign In
            </Link>
          </div>
        </Alert>
      ) : null}
    </div>
  );
};

export default VerifyEmailClient;
