"use client";

import { useEffect, useState } from "react";
import { Activity, Check, ChevronDown, Coins, Copy, Globe, Link2, Settings2, Star, Trash2, Wallet } from "lucide-react";
import StatusBadge from "@/app/admin/components/StatusBadge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { serverApiBase } from "@/utils/constants";
import CurrencyDefaultChips from "./CurrencyDefaultChips";
import {
  getProviderLabel,
  getProviderIcon,
  getConfigId,
  shortId,
  getEnvironment,
  getCountryInfo,
  bpsToPercent,
  CURRENCY_LIST,
} from "./constants";

function ConfirmTypedDialog({ open, title, description, confirmText, cancelText, danger = false, inputMatch, inputPlaceholder, inputMatchHint, onConfirm, onCancel }) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  const canConfirm = !inputMatch || typed === inputMatch;

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) onCancel?.(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription render={<div />}>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        {inputMatch ? (
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">
              Type the card name to confirm: <span className="font-mono text-foreground">{inputMatch}</span>
            </div>
            <Input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={inputPlaceholder || `Type: ${inputMatch}`}
              className="font-mono text-xs"
            />
            {inputMatchHint ? <p className="text-xs text-muted-foreground">{inputMatchHint}</p> : null}
          </div>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel>{cancelText || "Cancel"}</AlertDialogCancel>
          <AlertDialogAction variant={danger ? "destructive" : "default"} disabled={!canConfirm} onClick={onConfirm}>
            {confirmText || "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const GatewayCard = ({
  provider,
  config,
  isSelected,
  onToggleSelect,
  loading,
  busy,
  onToggleEnabled,
  onEdit,
  onMakeDefault,
  onDisconnect,
  onDefaultCurrencyChange,
  isLastActiveForProvider = false,
  inFlightAuthChallenges = [],
  isDefault = false,
  index,
  hideSelect = false,
  defaultDetailsOpen = false,
  inSheet = false,
}) => {
  const configurationId = getConfigId(config);
  const cardName = String(config?.name || config?.label || config?.title || "").trim() || `${getProviderLabel(provider)} ${index + 1}`;
  const webhookPath = provider === "stripe"
    ? "donations/webhook/stripe"
    : provider === "paypal"
      ? "donations/webhook/paypal"
      : "";
  const webhookUrl = webhookPath
    ? `${String(serverApiBase || "").replace(/\/+$/, "")}/${webhookPath}${configurationId ? `?gwConfId=${encodeURIComponent(configurationId)}` : ""}`
    : "";
  const enabled = Boolean(config?.enabled);
  const environment = getEnvironment(config);
  const isLive = environment === "live";
  const priority = Number(config?.priority ?? 50);
  const feeBps = Number(config?.feeBps ?? 0);
  const merchantCountry = String(config?.merchantCountry || "").trim();
  const countryInfo = getCountryInfo(merchantCountry);
  const scaMap = (() => {
    const map = {};
    if (config && typeof config.scaThresholdsByCurrency === "object" && config.scaThresholdsByCurrency !== null) {
      Object.entries(config.scaThresholdsByCurrency).forEach(([k, v]) => {
        const code = String(k || "").toUpperCase().trim();
        if (!/^[A-Z]{3}$/.test(code)) return;
        const n = Number(v);
        if (!Number.isNaN(n) && Number.isFinite(n) && n >= 0) map[code] = n;
      });
    } else if (config?.scaThresholdAmountMinor != null) {
      const legacyCurrency = String(config?.scaThresholdCurrency || "").toUpperCase().trim();
      const legacyAmount = Number(config.scaThresholdAmountMinor);
      if (/^[A-Z]{3}$/.test(legacyCurrency) && !Number.isNaN(legacyAmount) && legacyAmount >= 0) {
        map[legacyCurrency] = legacyAmount;
      }
    }
    return map;
  })();
  const scaEntries = Object.entries(scaMap).sort(([a], [b]) => a.localeCompare(b));
  const regionTags = Array.isArray(config?.regionTags)
    ? config.regionTags.map((t) => String(t || "").trim()).filter((t) => t.length > 0 && t.length <= 20).slice(0, 20)
    : [];
  const supportedCurrencies = Array.isArray(config?.supportedCurrencies) ? config.supportedCurrencies : [];
  const defaultCurrency = String(config?.defaultCurrency || supportedCurrencies[0] || "").trim();

  const circuitSuccesses = Number(config?.circuitSuccesses ?? config?.health?.successes ?? 0);
  const circuitFailures = Number(config?.circuitFailures ?? config?.health?.failures ?? 0);
  const lastSuccess = config?.lastSuccessAt ?? config?.health?.lastSuccess;
  const lastFailure = config?.lastFailureAt ?? config?.health?.lastFailure;
  const healthScore =
    circuitSuccesses + circuitFailures > 0
      ? Math.round((circuitSuccesses / (circuitSuccesses + circuitFailures)) * 100)
      : config?.healthScore != null
        ? Number(config.healthScore)
        : null;

  const [confirmDisable, setConfirmDisable] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [pendingNewState, setPendingNewState] = useState(null);
  const [webhookCopied, setWebhookCopied] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(Boolean(defaultDetailsOpen));

  async function handleCopyWebhook() {
    if (!webhookUrl) return;
    try {
      if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(webhookUrl);
      }
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 2000);
    } catch (_e) {
      setWebhookCopied(false);
    }
  }

  async function handleEnabledToggle(nextState) {
    if (nextState === false && isLastActiveForProvider) {
      setPendingNewState(nextState);
      setConfirmDisable(true);
      return;
    }
    await onToggleEnabled?.(provider, configurationId, nextState);
  }

  async function runDisableConfirm() {
    setConfirmDisable(false);
    await onToggleEnabled?.(provider, configurationId, pendingNewState);
    setPendingNewState(null);
  }

  async function runDisconnectConfirm() {
    setConfirmDisconnect(false);
    await onDisconnect?.(provider, configurationId);
  }

  const hasInFlight = Array.isArray(inFlightAuthChallenges) && inFlightAuthChallenges.length > 0;

  return (
    <Card
      className={`w-full min-w-0 max-w-full gap-0 overflow-hidden p-0 transition ${
        isSelected ? "ring-2 ring-primary/25" : ""
      } ${inSheet ? "border-0 shadow-none" : ""}`}
    >
      <div className="flex items-start gap-3 p-4">
        {!hideSelect ? (
          <div className="mt-1">
            <Checkbox
              checked={Boolean(isSelected)}
              aria-label={`Select ${cardName}`}
              onCheckedChange={() => onToggleSelect?.(`${provider}-${configurationId}`)}
            />
          </div>
        ) : null}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-lg">
              {getProviderIcon(provider)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="truncate text-sm font-semibold text-foreground">{cardName}</div>
                {isDefault ? (
                  <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">DEFAULT</Badge>
                ) : null}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span>{getProviderLabel(provider)}</span>
                {configurationId ? (
                  <Badge variant="outline" className="font-mono">{shortId(configurationId)}</Badge>
                ) : null}
                <Badge
                  variant="outline"
                  className={isLive ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800"}
                >
                  {isLive ? "LIVE" : "TEST"}
                </Badge>
                <StatusBadge tone={enabled ? "success" : "muted"}>{enabled ? "Enabled" : "Disabled"}</StatusBadge>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t bg-muted/30 px-4 py-3 text-xs text-foreground">
        <Globe className="size-4 shrink-0 text-muted-foreground" />
        {countryInfo ? (
          <span className="inline-flex items-center gap-1.5">
            <span>{countryInfo.flag}</span>
            <span className="font-semibold">{countryInfo.code}</span>
            <span className="text-muted-foreground">{countryInfo.name}</span>
          </span>
        ) : merchantCountry ? (
          <span className="font-semibold">{merchantCountry}</span>
        ) : (
          <span className="text-muted-foreground">Jurisdiction not set</span>
        )}
      </div>

      <div className="min-w-0 space-y-3 border-t bg-muted/30 p-4 text-xs">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Wallet className="size-3.5" /> Supported Currencies
          </div>
          <CurrencyDefaultChips
            supportedCurrencies={supportedCurrencies}
            defaultCurrency={defaultCurrency}
            provider={getProviderLabel(provider)}
            disabled={busy || loading || !configurationId}
            onChange={(nextCurrencies, nextDefault) =>
              onDefaultCurrencyChange?.(provider, configurationId, nextCurrencies, nextDefault)
            }
          />
        </div>
      </div>

      <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
        <div className="border-t px-4 py-2">
          <CollapsibleTrigger className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground">
            <ChevronDown className={`size-4 transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
            Details
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <div className="min-w-0 space-y-3 border-t bg-muted/30 p-4 text-xs">
            <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex min-w-0 items-start gap-2">
            <Globe className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">SCA Thresholds</div>
              <div className="text-foreground">
                {scaEntries.length > 0 ? (
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className="text-xs text-muted-foreground">SCA:</span>
                    {scaEntries.slice(0, 4).map(([code, amt]) => {
                      const symbol = (CURRENCY_LIST.find((c) => c.code === code) || {}).symbol || "";
                      return (
                        <Badge
                          key={code}
                          variant="outline"
                          title={`${code} threshold: ${symbol || code} ${(Number(amt) / 100).toFixed(2)} (minor units ${amt})`}
                          className="gap-1 font-semibold"
                        >
                          <span className="text-muted-foreground">{code}</span>
                          <span className="tabular-nums">{(Number(amt) / 100).toFixed(2)}</span>
                        </Badge>
                      );
                    })}
                    {scaEntries.length > 4 ? (
                      <Badge variant="outline" title={scaEntries.slice(4).map(([code, amt]) => `${code} ${(Number(amt) / 100).toFixed(2)}`).join(" · ")}>
                        +{scaEntries.length - 4}
                      </Badge>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-muted-foreground">None set</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <Coins className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Estimated Processing Fee</div>
              <div className="text-foreground">
                <span className="font-semibold">{feeBps} bps</span>
                <span className="ml-2 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  = {bpsToPercent(feeBps)} %
                </span>
                <div className="mt-0.5 text-xs text-muted-foreground">Used only to pick the cheaper card when you have more than one.</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Priority: <span className="font-semibold text-foreground">{priority}</span> / 100
                </div>
                {regionTags.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <span className="text-xs text-muted-foreground">Regions:</span>
                    {regionTags.slice(0, 8).map((t, i) => (
                      <Badge key={`${t}-${i}`} variant="outline" title={`Region tag: ${t}`}>{t}</Badge>
                    ))}
                    {regionTags.length > 8 ? (
                      <Badge variant="outline" title={regionTags.slice(8).join(" · ")}>+{regionTags.length - 8}</Badge>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {webhookUrl ? (
          <div className="flex min-w-0 items-start gap-2">
            <Link2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Webhook URL</div>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <code
                  className="min-w-0 flex-1 truncate rounded-lg border bg-background px-2 py-1.5 font-mono text-xs text-foreground"
                  title={webhookUrl}
                >
                  {webhookUrl}
                </code>
                <Button type="button" variant="outline" size="sm" onClick={handleCopyWebhook} title="Copy webhook URL" className="gap-1">
                  {webhookCopied ? <Check /> : <Copy />}
                  {webhookCopied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 items-start gap-2">
          <Activity className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Circuit Health</div>
            <div className="flex flex-wrap items-center gap-3 text-foreground">
              <div>
                <span className="font-semibold text-emerald-700">{circuitSuccesses}</span>
                <span className="text-xs text-muted-foreground"> ok</span>
                <span className="mx-1 text-muted-foreground">/</span>
                <span className="font-semibold text-red-700">{circuitFailures}</span>
                <span className="text-xs text-muted-foreground"> fail</span>
              </div>
              {healthScore != null ? (
                <div className="inline-flex items-center gap-1.5">
                  <Progress
                    value={healthScore}
                    className="w-16"
                    trackClassName="h-1.5"
                    indicatorClassName={healthScore >= 90 ? "bg-emerald-500" : healthScore >= 70 ? "bg-amber-500" : "bg-red-500"}
                  />
                  <span className={`text-xs font-semibold ${
                    healthScore >= 90 ? "text-emerald-700" : healthScore >= 70 ? "text-amber-700" : "text-red-700"
                  }`}>
                    {healthScore}/100
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">No traffic yet</span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              {lastSuccess ? <span>Last OK: {new Date(lastSuccess).toLocaleString()}</span> : null}
              {lastFailure ? <span>Last fail: {new Date(lastFailure).toLocaleString()}</span> : null}
            </div>
          </div>
        </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <div className="min-w-0 border-t p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onEdit?.(provider, config)} disabled={busy || loading} className="gap-1.5">
              <Settings2 />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onMakeDefault?.(provider, configurationId)}
              disabled={busy || loading || isDefault || !configurationId}
              className="gap-1.5"
              title="Use this card first for new payments"
            >
              <Star />
              Default
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDisconnect(true)}
              disabled={busy || loading || !configurationId}
              className="gap-1.5 text-destructive"
            >
              <Trash2 />
              Disconnect
            </Button>
          </div>
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
            <span className="text-xs font-semibold text-muted-foreground">Enabled</span>
            <Switch
              checked={enabled}
              onCheckedChange={handleEnabledToggle}
              disabled={busy || loading || !configurationId}
            />
          </div>
        </div>
      </div>

      <ConfirmTypedDialog
        open={confirmDisable}
        danger
        title={`Disable the last active ${getProviderLabel(provider)} gateway?`}
        description={
          `This is the last ENABLED ${getProviderLabel(provider)} configuration. ` +
          `If you disable it, donors will not be able to use ${getProviderLabel(provider)} payments. ` +
          `You can re-enable it later, but any in-flight ${getProviderLabel(provider)} challenges will fail.`
        }
        confirmText={`Disable last ${getProviderLabel(provider)} gateway`}
        cancelText="Keep enabled"
        onConfirm={runDisableConfirm}
        onCancel={() => {
          setConfirmDisable(false);
          setPendingNewState(null);
        }}
      />

      {hasInFlight ? (
        <ConfirmTypedDialog
          open={confirmDisconnect}
          danger
          title="Cannot disconnect — in-flight auth challenges"
          description={
            <>
              <p className="mb-2">The following in-flight authentication challenges are pending for this configuration:</p>
              <ul className="ml-4 list-disc space-y-1">
                {inFlightAuthChallenges.slice(0, 5).map((ch, i) => (
                  <li key={i} className="font-mono text-xs">
                    {ch.donationId || ch.id} · {ch.type || "3DS"} · {ch.status}
                  </li>
                ))}
                {inFlightAuthChallenges.length > 5 ? (
                  <li className="font-mono text-xs text-muted-foreground">+{inFlightAuthChallenges.length - 5} more...</li>
                ) : null}
              </ul>
              <p className="mt-2">
                Wait for them to complete/expire, or cancel them from the Schedules page. Hard-blocked.
              </p>
            </>
          }
          confirmText="Understood (blocked)"
          cancelText="Close"
          onConfirm={() => setConfirmDisconnect(false)}
          onCancel={() => setConfirmDisconnect(false)}
        />
      ) : (
        <ConfirmTypedDialog
          open={confirmDisconnect}
          danger
          title={`Disconnect "${cardName}"?`}
          description="This permanently removes credentials for this gateway card from the server. Any secrets saved on the API will be wiped. This action cannot be undone."
          confirmText={`Yes, disconnect "${cardName}"`}
          cancelText="Cancel"
          inputMatch={cardName}
          inputPlaceholder={`Type: ${cardName}`}
          inputMatchHint="Type the exact card name to confirm."
          onConfirm={runDisconnectConfirm}
          onCancel={() => setConfirmDisconnect(false)}
        />
      )}
    </Card>
  );
};

export default GatewayCard;
