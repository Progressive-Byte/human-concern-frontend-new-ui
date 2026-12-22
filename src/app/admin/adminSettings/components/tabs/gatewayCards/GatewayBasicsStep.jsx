"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronsUpDown, CreditCard, Building2, CircleDollarSign } from "lucide-react";
import { COUNTRY_LIST } from "./constants";
import CurrencyMultiSelect from "./CurrencyDefaultChips";
import RegionMultiSelect from "./RegionMultiSelect";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
          <span>{title}</span>
        </CardTitle>
        {subtitle ? <CardDescription className="text-xs">{subtitle}</CardDescription> : null}
      </CardHeader>
      <CardContent className="border-t px-4 py-4">{children}</CardContent>
    </Card>
  );
}

function SearchableCountryDropdown({ value, onChange, placeholder = "Select country", invalid = false }) {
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
        className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-background px-3 text-left text-sm shadow-xs outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
          invalid && !value ? "border-destructive" : "border-input"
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

const GatewayBasicsStep = ({ provider, providerLocked, switchProvider, form, setForm, errors, envValue, effectiveEnv }) => {
  const providerLabel = provider === "paypal" ? "PayPal" : "Stripe";
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    return (
      Number(form.priority ?? 50) !== 50 ||
      (Array.isArray(form.regionTags) && form.regionTags.length > 0)
    );
  });
  const hasAdvancedError = Boolean(errors?.regionTags);

  useEffect(() => {
    if (hasAdvancedError) setAdvancedOpen(true);
  }, [hasAdvancedError]);

  return (
    <div className="space-y-4">
      <SectionCard
        icon={<CreditCard className="size-4" />}
        title="Payment provider"
        subtitle={providerLocked ? "Provider cannot be changed while editing." : "Choose where the donation money will go."}
      >
        <RadioGroup
          value={provider}
          onValueChange={switchProvider}
          disabled={providerLocked}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          <div
            onClick={() => !providerLocked && switchProvider("stripe")}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
              provider === "stripe" ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-border hover:bg-muted/40"
            }`}
          >
            <RadioGroupItem value="stripe" id="gateway-provider-stripe" disabled={providerLocked} className="mt-0.5" />
            <div className="min-w-0">
              <Label htmlFor="gateway-provider-stripe" className="cursor-pointer font-medium">Stripe</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">Cards, Apple Pay and Google Pay.</p>
            </div>
          </div>
          <div
            onClick={() => !providerLocked && switchProvider("paypal")}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
              provider === "paypal" ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-border hover:bg-muted/40"
            }`}
          >
            <RadioGroupItem value="paypal" id="gateway-provider-paypal" disabled={providerLocked} className="mt-0.5" />
            <div className="min-w-0">
              <Label htmlFor="gateway-provider-paypal" className="cursor-pointer font-medium">PayPal</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">PayPal wallet and card payments.</p>
            </div>
          </div>
        </RadioGroup>
      </SectionCard>

      <SectionCard
        icon={<Building2 className="size-4" />}
        title="Card details"
        subtitle="Give this card a name and choose test or live."
      >
        <div className="space-y-4">
          <Field data-invalid={Boolean(errors?.name)}>
            <FieldLabel htmlFor="gateway-name">Card name *</FieldLabel>
            <Input
              id="gateway-name"
              value={form.name || ""}
              onChange={(e) => setForm((p) => ({ ...(p || {}), name: e.target.value }))}
              placeholder={provider === "stripe" ? "Main Stripe Live" : "Main PayPal Live"}
              aria-invalid={Boolean(errors?.name)}
            />
            <FieldDescription>Only you see this name. Example: Main Stripe Live.</FieldDescription>
            <FieldError>{errors?.name}</FieldError>
          </Field>

          <div className="grid grid-cols-1 gap-4">
            <Field>
              <FieldLabel>Mode *</FieldLabel>
              <RadioGroup
                value={envValue}
                onValueChange={(v) => setForm((p) => ({ ...(p || {}), environment: v }))}
                className="grid grid-cols-2 gap-2"
              >
                <div
                  onClick={() => setForm((p) => ({ ...(p || {}), environment: "TEST" }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                    envValue === "TEST" ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <RadioGroupItem value="TEST" id="gateway-env-test" />
                  <Label htmlFor="gateway-env-test" className="cursor-pointer">
                    <span className="block text-sm font-medium leading-tight">Test</span>
                    <span className="block text-xs font-normal leading-tight text-muted-foreground">Fake payments for testing</span>
                  </Label>
                </div>
                <div
                  onClick={() => setForm((p) => ({ ...(p || {}), environment: "LIVE" }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                    envValue === "LIVE" ? "border-primary bg-primary/[0.03] ring-1 ring-primary/20" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <RadioGroupItem value="LIVE" id="gateway-env-live" />
                  <Label htmlFor="gateway-env-live" className="cursor-pointer">
                    <span className="block text-sm font-medium leading-tight">Live</span>
                    <span className="block text-xs font-normal leading-tight text-muted-foreground">Real donations</span>
                  </Label>
                </div>
              </RadioGroup>
            </Field>

            <Field data-invalid={Boolean(errors?.merchantCountry)}>
              <FieldLabel>Business country {effectiveEnv === "live" ? "*" : ""}</FieldLabel>
              <SearchableCountryDropdown
                value={form.merchantCountry || ""}
                onChange={(code) => setForm((p) => ({ ...(p || {}), merchantCountry: code }))}
                placeholder="Select your business country"
                invalid={Boolean(errors?.merchantCountry)}
              />
              {errors?.merchantCountry ? (
                <FieldError>{errors.merchantCountry}</FieldError>
              ) : (
                <FieldDescription>
                  Country where your business is registered.{effectiveEnv === "test" ? " Optional for Test mode." : ""}
                </FieldDescription>
              )}
            </Field>
          </div>

          <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
            <Checkbox
              id="gateway-default-config"
              checked={Boolean(form.isDefault)}
              onCheckedChange={(checked) => setForm((p) => ({ ...(p || {}), isDefault: Boolean(checked) }))}
            />
            <Label htmlFor="gateway-default-config" className="block cursor-pointer font-normal">
              <div className="text-sm font-medium text-foreground">Make this the default card</div>
              <div className="mt-0.5 text-xs text-muted-foreground">New donations try this card first.</div>
            </Label>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        icon={<CircleDollarSign className="size-4" />}
        title="Preferred currencies"
        subtitle="Choose which currencies should use this card first. Other currencies can still use it."
      >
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
      </SectionCard>

      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <div className="overflow-hidden rounded-xl border">
          <CollapsibleTrigger
            type="button"
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
          >
            <div className="min-w-0 text-sm font-medium text-foreground">Advanced settings (optional)</div>
            <ChevronDown
              className={`size-4 shrink-0 text-muted-foreground transition-transform ${advancedOpen ? "rotate-180" : ""}`}
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="divide-y border-t">
              <div className="grid grid-cols-1 gap-3 px-4 py-3.5 md:grid-cols-[250px_minmax(0,1fr)] md:items-start">
                <div>
                  <div className="text-sm font-medium text-foreground">Priority</div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Lower number is tried first. Leave 50 if unsure.
                  </p>
                </div>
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
                  className="w-28 tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 px-4 py-3.5 md:grid-cols-[250px_minmax(0,1fr)] md:items-start">
                <div>
                  <div className="text-sm font-medium text-foreground">Preferred regions</div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Choose which regions should use this card first. Leave empty to treat all regions the same.
                  </p>
                </div>
                <div className="space-y-1">
                  <RegionMultiSelect
                    value={form.regionTags || []}
                    onChange={(next) => setForm((p) => ({ ...(p || {}), regionTags: next }))}
                  />
                  {errors?.regionTags ? <p className="text-xs text-destructive">{errors.regionTags}</p> : null}
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </div>
  );
};

export default GatewayBasicsStep;
