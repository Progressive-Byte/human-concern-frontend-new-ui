"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ChevronsUpDown, CreditCard, Globe2, Building2, CircleDollarSign, Plus, X } from "lucide-react";
import { COUNTRY_LIST, CURRENCY_LIST, bpsToPercent } from "./constants";
import CurrencyMultiSelect from "./CurrencyDefaultChips";
import RegionMultiSelect from "./RegionMultiSelect";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <Card className="gap-0 shadow-sm">
      <CardHeader className="px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {icon ? <span className="inline-flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">{icon}</span> : null}
          {title}
        </CardTitle>
        {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
      </CardHeader>
      <div className="border-t" />
      <CardContent className="px-4 py-4">{children}</CardContent>
    </Card>
  );
}

function SearchableCountryDropdown({ value, onChange, placeholder = "Select country", required }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = COUNTRY_LIST.find((c) => c.code === value);

  const filtered = COUNTRY_LIST.filter(
    (c) =>
      !search.trim() ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 50);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger
        type="button"
        className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-transparent px-3 text-left text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
          required && !value ? "border-destructive" : "border-input"
        }`}
      >
        {selected ? (
          <span className="inline-flex min-w-0 items-center gap-2">
            <span className="text-base leading-none">{selected.flag}</span>
            <span className="font-semibold">{selected.code}</span>
            <span className="truncate text-muted-foreground">— {selected.name}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[340px] max-w-[calc(100vw-2rem)] p-0">
        <Command shouldFilter={false}>
          <CommandInput value={search} onValueChange={setSearch} placeholder="Search country, code or name…" />
          <CommandList>
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">No countries match.</div>
            ) : (
              <CommandGroup>
                {filtered.map((c) => (
                  <CommandItem
                    key={c.code}
                    value={c.code}
                    data-checked={c.code === value}
                    onSelect={() => {
                      onChange(c.code);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <span className="text-base leading-none">{c.flag}</span>
                    <span className="w-10 shrink-0 text-xs font-bold text-foreground">{c.code}</span>
                    <span className="flex-1 truncate text-sm text-muted-foreground">{c.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function AddScaThresholdDropdown({ addable, onPick }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const options = useMemo(() => {
    const q = search.trim().toLowerCase();
    const suggestedSet = new Set(addable);
    const suggested = [];
    const others = [];
    for (const c of CURRENCY_LIST) {
      if (q && !(
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.symbol || "").toLowerCase().includes(q)
      )) continue;
      if (suggestedSet.has(c.code)) suggested.push(c);
      else others.push(c);
    }
    return { suggested, others };
  }, [search, addable]);

  const hasSuggested = options.suggested.length > 0;
  const hasOthers = options.others.length > 0;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger
        type="button"
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-3 text-left text-sm font-semibold outline-none transition hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="inline-flex items-center gap-1.5">
          <Plus className="size-4" />
          Add SCA threshold for a currency…
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[340px] max-w-[calc(100vw-2rem)] p-0">
        <Command shouldFilter={false}>
          <CommandInput value={search} onValueChange={setSearch} placeholder="Search currency, code or symbol…" />
          <CommandList>
            {!hasSuggested && !hasOthers ? (
              <div className="py-6 text-center text-sm text-muted-foreground">No currencies match.</div>
            ) : null}
            {hasSuggested ? (
              <CommandGroup heading="Suggested · from your Supported Currencies">
                {options.suggested.map((c) => (
                  <CommandItem
                    key={`s-${c.code}`}
                    value={`s-${c.code}`}
                    onSelect={() => {
                      onPick(c.code);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <span className="text-base leading-none">{c.flag || "💱"}</span>
                    <span className="w-10 shrink-0 text-xs font-bold text-foreground">{c.code}</span>
                    <span className="flex-1 truncate text-sm">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.symbol || ""}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {hasOthers ? (
              <CommandGroup heading="Other currencies">
                {options.others.slice(0, hasSuggested ? 40 : 60).map((c) => (
                  <CommandItem
                    key={`o-${c.code}`}
                    value={`o-${c.code}`}
                    onSelect={() => {
                      onPick(c.code);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <span className="text-base leading-none">{c.flag || "💱"}</span>
                    <span className="w-10 shrink-0 text-xs font-bold text-foreground">{c.code}</span>
                    <span className="flex-1 truncate text-sm">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.symbol || ""}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ScaThresholdsMapEditor({ value, onChange, supportedCurrencies = [], errors = {} }) {
  const sanitizedMap = useMemo(() => {
    const out = {};
    if (value && typeof value === "object") {
      Object.entries(value).forEach(([k, v]) => {
        const code = String(k || "").toUpperCase().trim();
        if (!/^[A-Z]{3}$/.test(code)) return;
        const n = Number(v);
        out[code] = Number.isNaN(n) || n < 0 ? 0 : Math.trunc(n);
      });
    }
    return out;
  }, [value]);

  const supportedSet = useMemo(
    () => new Set((supportedCurrencies || []).map((c) => String(c || "").toUpperCase()).filter(Boolean)),
    [supportedCurrencies]
  );

  const rows = useMemo(() => {
    const arr = [];
    Object.entries(sanitizedMap).forEach(([code, amount]) => {
      arr.push({ code, amount });
    });
    arr.sort((a, b) => a.code.localeCompare(b.code));
    return arr;
  }, [sanitizedMap]);

  function updateAmount(code, rawValue) {
    const next = { ...sanitizedMap };
    if (rawValue === "" || rawValue == null) {
      next[code] = 0;
    } else {
      const n = Number(rawValue);
      next[code] = Number.isNaN(n) ? 0 : Math.max(0, Math.trunc(n));
    }
    onChange(next);
  }
  function removeRow(code) {
    const next = { ...sanitizedMap };
    delete next[code];
    onChange(next);
  }
  function addRow(code) {
    const c = String(code || "").toUpperCase().trim();
    if (!/^[A-Z]{3}$/.test(c)) return;
    if (Object.prototype.hasOwnProperty.call(sanitizedMap, c)) return;
    onChange({ ...sanitizedMap, [c]: 0 });
  }

  const addable = (() => {
    const list = [];
    supportedSet.forEach((code) => {
      if (!Object.prototype.hasOwnProperty.call(sanitizedMap, code)) list.push(code);
    });
    list.sort();
    return list;
  })();

  return (
    <div className="space-y-2">
      {rows.length === 0 ? (
        <div className="rounded-lg border border-input bg-muted/40 px-4 py-5 text-center">
          <div className="text-sm font-semibold text-foreground">No SCA thresholds set</div>
          <div className="mt-1 text-xs text-muted-foreground">
            All currencies fall back to LENIENT mode — no 3DS forced, issuer-bank decides.
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <div className="grid grid-cols-[1fr_auto] items-center gap-2 border-b bg-muted/50 px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <div>Currency · SCA threshold (minor units)</div>
            <div className="w-10" />
          </div>
          {rows.map(({ code, amount }, i) => {
            const info = CURRENCY_LIST.find((c) => c.code === code) || { flag: "💱", symbol: "", name: code };
            const decimalized = (() => {
              const n = Number(amount);
              if (Number.isNaN(n)) return "—";
              return (n / 100).toFixed(2);
            })();
            const rowError = errors[`sca_${code}`];
            return (
              <div key={code + i} className="grid grid-cols-[1fr_auto] items-center gap-2 border-b px-3.5 py-2.5 last:border-b-0">
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">{info.flag || "💱"}</span>
                  <div className="flex w-12 shrink-0 items-center gap-1">
                    <span className="text-xs font-bold text-foreground">{code}</span>
                    {supportedSet.has(code) ? null : (
                      <AlertTriangle
                        className="size-3.5 text-amber-600"
                        title="Warning: this currency is NOT ticked in Supported Currencies (above) — it will be ignored by routing until added."
                      />
                    )}
                  </div>
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={amount == null || amount === "" ? "" : Number(amount)}
                      onChange={(e) => updateAmount(code, e.target.value)}
                      placeholder="e.g. 5000 = 50.00"
                      aria-invalid={Boolean(rowError)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="w-24 shrink-0 rounded-md bg-muted px-2.5 py-1.5 text-right text-xs font-semibold tabular-nums text-foreground">
                    <span className="mr-0.5 text-muted-foreground">{info.symbol || ""}</span>
                    {decimalized}
                  </div>
                </div>
                <div className="flex w-10 justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => removeRow(code)}
                    aria-label={`Remove ${code} threshold`}
                  >
                    <X />
                  </Button>
                </div>
                {rowError ? (
                  <div className="col-span-[1_/_-1] -mt-1.5 pl-[calc(1.5rem+0.625rem+3rem)] text-xs text-destructive">
                    {rowError}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <AddScaThresholdDropdown addable={addable} onPick={addRow} />
    </div>
  );
}

const GatewayBasicsStep = ({ provider, providerLocked, switchProvider, form, setForm, errors, envValue, effectiveEnv }) => {
  const providerLabel = provider === "paypal" ? "PayPal" : "Stripe";

  return (
    <div className="space-y-4">
      <SectionCard
        icon={<CreditCard className="size-4" />}
        title="Payment Provider"
        subtitle={providerLocked ? "Provider is locked when editing. Create a new card to switch." : "Choose which payment network this card connects to."}
      >
        <RadioGroup
          value={provider}
          onValueChange={switchProvider}
          disabled={providerLocked}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          <div
            onClick={() => !providerLocked && switchProvider("stripe")}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${provider === "stripe" ? "border-primary bg-primary/5" : "border-border"}`}
          >
            <RadioGroupItem value="stripe" id="gateway-provider-stripe" disabled={providerLocked} className="mt-0.5" />
            <div className="min-w-0">
              <Label htmlFor="gateway-provider-stripe" className="cursor-pointer font-semibold">Stripe</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Card + Apple Pay / Google Pay. Default fee: <span className="font-bold tabular-nums text-foreground">2.90%</span>
              </p>
            </div>
          </div>
          <div
            onClick={() => !providerLocked && switchProvider("paypal")}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${provider === "paypal" ? "border-primary bg-primary/5" : "border-border"}`}
          >
            <RadioGroupItem value="paypal" id="gateway-provider-paypal" disabled={providerLocked} className="mt-0.5" />
            <div className="min-w-0">
              <Label htmlFor="gateway-provider-paypal" className="cursor-pointer font-semibold">PayPal</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Wallet + Card. Default fee: <span className="font-bold tabular-nums text-foreground">3.49%</span>
              </p>
            </div>
          </div>
        </RadioGroup>
      </SectionCard>

      <SectionCard icon={<Building2 className="size-4" />} title="Gateway Identity" subtitle="Basic information about this gateway card">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_200px]">
          <div className="grid grid-cols-1 gap-4">
            <Field data-invalid={Boolean(errors?.name)}>
              <FieldLabel htmlFor="gateway-name">Configuration Name *</FieldLabel>
              <Input
                id="gateway-name"
                value={form.name || ""}
                onChange={(e) => setForm((p) => ({ ...(p || {}), name: e.target.value }))}
                placeholder={provider === "stripe" ? "Primary Stripe Live" : "Primary PayPal Live"}
                aria-invalid={Boolean(errors?.name)}
              />
              <FieldError>{errors?.name}</FieldError>
            </Field>

            <Field>
              <FieldLabel>Environment *</FieldLabel>
              <RadioGroup
                value={envValue}
                onValueChange={(v) => setForm((p) => ({ ...(p || {}), environment: v }))}
                className="grid grid-cols-2 gap-2"
              >
                <div
                  onClick={() => setForm((p) => ({ ...(p || {}), environment: "TEST" }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${envValue === "TEST" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <RadioGroupItem value="TEST" id="gateway-env-test" />
                  <Label htmlFor="gateway-env-test" className="cursor-pointer">Test</Label>
                </div>
                <div
                  onClick={() => setForm((p) => ({ ...(p || {}), environment: "LIVE" }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${envValue === "LIVE" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <RadioGroupItem value="LIVE" id="gateway-env-live" />
                  <Label htmlFor="gateway-env-live" className="cursor-pointer">Live</Label>
                </div>
              </RadioGroup>
              <FieldDescription>Choose Test (sandbox) for trial/dev credentials or Live for real payments</FieldDescription>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="gateway-priority">Priority</FieldLabel>
            <Input
              id="gateway-priority"
              type="number"
              min={0}
              max={100}
              value={Number(form.priority ?? 50)}
              onChange={(e) => {
                const n = Number(e.target.value);
                setForm((p) => ({ ...(p || {}), priority: isNaN(n) ? 0 : Math.min(100, Math.max(0, n)) }));
              }}
              className="text-center font-bold tabular-nums"
            />
            <FieldDescription>0 lowest, 100 highest</FieldDescription>
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        icon={<Globe2 className="size-4" />}
        title="Jurisdiction & SCA Rules"
        subtitle="Merchant country + per-currency 3DS exemption thresholds"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors?.merchantCountry)}>
            <FieldLabel>Merchant Country {effectiveEnv === "live" ? "*" : ""}</FieldLabel>
            <SearchableCountryDropdown
              value={form.merchantCountry || ""}
              onChange={(code) => setForm((p) => ({ ...(p || {}), merchantCountry: code }))}
              placeholder="Select your registered merchant country"
              required={effectiveEnv === "live"}
            />
            {errors?.merchantCountry ? (
              <FieldError>{errors.merchantCountry}</FieldError>
            ) : effectiveEnv === "live" ? (
              <FieldDescription>Required for LIVE</FieldDescription>
            ) : null}
          </Field>

          <Field data-invalid={Boolean(Object.keys(errors || {}).find((k) => k.startsWith("sca_")))}>
            <FieldLabel>SCA Thresholds</FieldLabel>
            <FieldDescription>
              Per-currency Strong Customer Authentication exemption. Currencies not listed here use LENIENT fallback (no 3DS forced, bank decides). Values are MINOR UNITS (no decimals): e.g. EUR 50.00 = 5000.
            </FieldDescription>
            <ScaThresholdsMapEditor
              supportedCurrencies={form.supportedCurrencies || []}
              value={form.scaThresholdsByCurrency || {}}
              errors={errors || {}}
              onChange={(nextMap) => setForm((p) => ({ ...(p || {}), scaThresholdsByCurrency: nextMap }))}
            />
            {Object.keys(errors || {}).find((k) => k.startsWith("sca_")) ? (
              <FieldError>See row errors above.</FieldError>
            ) : null}
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        icon={<CircleDollarSign className="size-4" />}
        title="Pricing & Rules"
        subtitle="Processing fee, routing tags & accepted currencies"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors?.feeBps)}>
            <FieldLabel htmlFor="gateway-fee">Processing Fee</FieldLabel>
            <div className="flex items-center gap-3">
              <Input
                id="gateway-fee"
                type="number"
                min={0}
                max={5000}
                value={Number(form.feeBps ?? 0)}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm((p) => ({ ...(p || {}), feeBps: isNaN(n) ? 0 : Math.min(5000, Math.max(0, n)) }));
                }}
                className="font-bold tabular-nums"
                aria-invalid={Boolean(errors?.feeBps)}
              />
              <div className="shrink-0 rounded-lg bg-muted px-4 py-2 text-sm font-bold text-foreground tabular-nums">
                {bpsToPercent(form.feeBps)}%
              </div>
            </div>
            <FieldDescription>0 to 5000 bps (100 bps = 1%)</FieldDescription>
            <FieldError>{errors?.feeBps}</FieldError>
          </Field>

          <Field data-invalid={Boolean(errors?.regionTags)}>
            <FieldLabel>Region Tags</FieldLabel>
            <FieldDescription>
              Fixed routing labels from a standard region list. Used by order-region rules, fraud-signals, and ops dashboards to slice traffic by jurisdiction.
            </FieldDescription>
            <RegionMultiSelect
              value={form.regionTags || []}
              onChange={(next) => setForm((p) => ({ ...(p || {}), regionTags: next }))}
            />
            <FieldError>{errors?.regionTags}</FieldError>
          </Field>
        </div>

        <div className="mt-6">
          <Field>
            <FieldLabel>Supported Currencies</FieldLabel>
            <FieldDescription>Tick to include, click Make Default to set the settlement default</FieldDescription>
            <CurrencyMultiSelect
              supportedCurrencies={form.supportedCurrencies || []}
              defaultCurrency={form.defaultCurrency || ""}
              provider={providerLabel}
              onChange={(nextCurrencies, nextDefault) =>
                setForm((p) => ({
                  ...(p || {}),
                  supportedCurrencies: nextCurrencies,
                  defaultCurrency: nextDefault,
                }))
              }
            />
          </Field>
        </div>
      </SectionCard>
    </div>
  );
};

export default GatewayBasicsStep;
