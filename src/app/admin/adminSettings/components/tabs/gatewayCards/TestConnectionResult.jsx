"use client";

import { CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const TestConnectionResult = ({ result, onClose }) => {
  if (!result) return null;

  const { loading, success, data, error } = result;

  return (
    <div className="mt-3 rounded-lg border bg-muted/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            {loading ? (
              <>
                <Loader2 className="animate-spin" />
                Running canary connection test...
              </>
            ) : success ? (
              <>
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="size-3.5" />
                </span>
                Canary test passed
              </>
            ) : (
              <>
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <XCircle className="size-3.5" />
                </span>
                Canary test failed
              </>
            )}
          </div>

          {!loading && success && data ? (
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              {data.provider ? (
                <div>Provider: <span className="font-semibold text-foreground">{data.provider}</span></div>
              ) : null}
              {data.amountMinor !== undefined && data.currency ? (
                <div>
                  Canary amount: <span className="font-semibold text-foreground">
                    {data.currency} {Number(data.amountMinor) / 100}
                  </span> (auth-only, then voided)
                </div>
              ) : null}
              {data.transactionId || data.paymentIntentId || data.id ? (
                <div>
                  Transaction ID: <span className="font-mono text-xs text-foreground">
                    {data.transactionId || data.paymentIntentId || data.id}
                  </span>
                </div>
              ) : null}
              {data.latencyMs ? (
                <div>
                  Round-trip latency: <span className="font-semibold text-emerald-700">{data.latencyMs}ms</span>
                </div>
              ) : null}
              {data.status ? (
                <div>Status: <span className="font-semibold text-emerald-700">{data.status}</span></div>
              ) : null}
              {data.environment ? (
                <div>Environment: <span className="font-semibold text-foreground">{data.environment}</span></div>
              ) : null}
            </div>
          ) : null}

          {!loading && !success ? (
            <div className="mt-2 text-xs text-destructive">
              {error?.message || error?.error || String(error || "Unknown error during canary test.")}
              {error?.code ? <span className="ml-2 font-mono text-xs">[{error.code}]</span> : null}
            </div>
          ) : null}
        </div>

        {!loading && onClose ? (
          <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label="Dismiss result">
            <X />
          </Button>
        ) : null}
      </div>
    </div>
  );
};

export default TestConnectionResult;
