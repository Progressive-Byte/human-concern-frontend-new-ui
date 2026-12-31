"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InfoHint } from "../builder/SettingsBlocks";

const PROVIDER_LABELS = { stripe: "Stripe", paypal: "PayPal", bank_transfer: "Bank transfer" };

const methodKey = (method) => `${method.provider}:${method.configurationId}`;

function methodLabel(method) {
  return `${PROVIDER_LABELS[method.provider] || method.provider} · ${method.name || "Unnamed"}`;
}

/** The method each provider starts with: its default in Settings, or its first enabled one. */
function defaultMethods(options) {
  return ["stripe", "paypal"]
    .map((provider) => {
      const list = options.filter((method) => method.provider === provider);
      return list.find((method) => method.isDefault) || list[0];
    })
    .filter(Boolean);
}

/**
 * Payment methods of a form. An empty `value` means "follow Settings", so the defaults are only
 * shown here and not saved: the form then keeps working when the default changes in Settings.
 */
const PaymentMethodsPicker = ({ options = [], value = [], onChange, disabled = false }) => {
  const [editing, setEditing] = useState(false);

  if (!options.length) {
    return (
      <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
        No enabled payment methods available. Enable a gateway configuration in Settings → Payment first.
      </div>
    );
  }

  const usesDefault = value.length === 0;
  const current = usesDefault ? defaultMethods(options) : value;
  const currentKeys = new Set(current.map(methodKey));

  function toggle(method) {
    const key = methodKey(method);
    if (currentKeys.has(key)) {
      onChange?.(current.filter((item) => methodKey(item) !== key));
      return;
    }
    onChange?.([...current, method]);
  }

  return (
    <div className="space-y-3 rounded-lg border bg-background p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {editing ? (
            <span className="text-sm font-medium text-foreground">Choose payment methods</span>
          ) : (
            <>
              {current.length ? (
                current.map((method) => (
                  <span key={methodKey(method)} className="text-sm font-medium text-foreground">
                    {methodLabel(method)}
                    {method === current[current.length - 1] ? "" : ","}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">None selected</span>
              )}
              {usesDefault && current.length ? <Badge variant="secondary">Default</Badge> : null}
            </>
          )}
          <InfoHint
            text="Donors pay with these. The default comes from Settings. Click Change to pick others for this form."
            label="About payment methods"
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {editing && !usesDefault ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange?.([])} disabled={disabled}>
              Use default
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={editing}
            onClick={() => setEditing((open) => !open)}
            disabled={disabled}
          >
            {editing ? "Done" : "Change"}
          </Button>
        </div>
      </div>

      {editing ? (
        <div className="flex flex-wrap gap-2">
          {options.map((method) => {
            const selected = currentKeys.has(methodKey(method));
            return (
              <Button
                key={methodKey(method)}
                type="button"
                variant={selected ? "default" : "outline"}
                aria-pressed={selected}
                onClick={() => toggle(method)}
                disabled={disabled}
                title={method.configurationId}
                className="min-h-11 sm:min-h-9"
              >
                {methodLabel(method)}
              </Button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export default PaymentMethodsPicker;
