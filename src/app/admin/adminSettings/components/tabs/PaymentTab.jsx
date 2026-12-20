"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, CreditCard, Plus, X } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import GatewayCard from "./gatewayCards/GatewayCard";
import GatewayListTable from "./gatewayCards/GatewayListTable";
import GatewayCardFormModal from "./gatewayCards/GatewayCardFormModal";
import BulkGatewayActionsToolbar from "./gatewayCards/BulkGatewayActionsToolbar";
import {
  PROVIDERS,
  getProviderLabel,
  getConfigId,
  getEnvironment,
} from "./gatewayCards/constants";

import {
  updateAdminPaymentGatewayConfigurationExtended,
  setAdminPaymentGatewayEnabledExtended,
  setAdminPaymentGatewayDefault,
  disconnectAdminPaymentGateway,
  getAdminPaymentOrchestration,
  updateAdminPaymentOrchestration,
} from "@/services/admin";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";

function normalizeGateways(value) {
  const rawGateways = Array.isArray(value?.gateways)
    ? value.gateways
    : value?.gateways && typeof value.gateways === "object"
      ? Object.values(value.gateways)
      : [];

  const byProvider = new Map(rawGateways.map((gateway) => [String(gateway?.provider || gateway?.id || "").toLowerCase(), gateway]));

  return PROVIDERS.map((provider) => {
    const gateway = byProvider.get(provider) || {};
    const activeConfigurationIds = Array.isArray(gateway?.activeConfigurationIds)
      ? gateway.activeConfigurationIds.map((id) => getConfigId({ configurationId: id })).filter(Boolean)
      : [];
    const activeConfigurationId = activeConfigurationIds[0] || (gateway?.activeConfigurationId ? getConfigId({ configurationId: gateway.activeConfigurationId }) : "");
    const defaultConfigurationId = getConfigId({ configurationId: gateway?.defaultConfigurationId });
    const configurations = (Array.isArray(gateway?.configurations) ? gateway.configurations : []).map((config) => {
      const configurationId = getConfigId(config);
      return {
        ...config,
        provider,
        configurationId,
        enabled:
          typeof config?.enabled === "boolean"
            ? config.enabled
            : Boolean(configurationId && (activeConfigurationIds.includes(configurationId) || activeConfigurationId === configurationId)),
        isDefault:
          Boolean(config?.isDefault ?? config?.default ?? configurationId === defaultConfigurationId),
      };
    });

    return {
      ...gateway,
      provider,
      activeConfigurationId,
      activeConfigurationIds,
      configurations,
      configured: Boolean(gateway?.configured ?? gateway?.isConfigured ?? gateway?.hasConfiguration ?? configurations.length > 0),
      enabled: Boolean(gateway?.enabled ?? configurations.some((config) => config.enabled)),
    };
  });
}

function flattenAllConfigs(gateways) {
  const all = [];
  gateways.forEach((g) => {
    (Array.isArray(g?.configurations) ? g.configurations : []).forEach((cfg) => {
      all.push({ provider: g.provider, ...cfg });
    });
  });
  return all;
}

function keyOf(cfg) {
  return `${cfg.provider}-${getConfigId(cfg)}`;
}

const PaymentTab = ({ value, loading, busy, onConfigure, onToggleEnabled, onDisconnect, refresh }) => {
  const toast = useToast();
  const gateways = useMemo(() => normalizeGateways(value), [value]);
  const allConfigs = useMemo(() => flattenAllConfigs(gateways), [gateways]);

  const [providerFilter, setProviderFilter] = useState("all");
  const [enabledFilter, setEnabledFilter] = useState("all");
  const [envFilter, setEnvFilter] = useState("all");

  const [selected, setSelected] = useState(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [initialProvider, setInitialProvider] = useState("stripe");
  const [localBusy, setLocalBusy] = useState(false);
  const [errors, setErrors] = useState([]);

  const [orchestration, setOrchestration] = useState(() => ({
    allowCrossProviderFallback: Boolean(value?.orchestration?.allowCrossProviderFallback),
    crossProviderFallbackOnlySameRegion: value?.orchestration?.crossProviderFallbackOnlySameRegion !== false,
  }));
  const [orchestrationBusy, setOrchestrationBusy] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [detailKey, setDetailKey] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await getAdminPaymentOrchestration();
        const data = res?.data ?? res;
        if (alive && data?.orchestration) {
          setOrchestration({
            allowCrossProviderFallback: Boolean(data.orchestration.allowCrossProviderFallback),
            crossProviderFallbackOnlySameRegion: data.orchestration.crossProviderFallbackOnlySameRegion !== false,
          });
        }
      } catch {
        // Fall back to whatever the parent already provided.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function handleOrchestrationToggle(key, next) {
    const previous = orchestration;
    setOrchestration((prev) => ({ ...prev, [key]: next }));
    setOrchestrationBusy(true);
    try {
      const res = await updateAdminPaymentOrchestration({ [key]: next });
      const data = res?.data ?? res;
      if (data?.orchestration) {
        setOrchestration({
          allowCrossProviderFallback: Boolean(data.orchestration.allowCrossProviderFallback),
          crossProviderFallbackOnlySameRegion: data.orchestration.crossProviderFallbackOnlySameRegion !== false,
        });
      }
      toast.success("Fallback setting updated");
    } catch (e) {
      setOrchestration(previous);
      pushError(e?.message || String(e));
    } finally {
      setOrchestrationBusy(false);
    }
  }

  function pushError(msg) {
    setErrors((prev) => [...prev.slice(-4), { id: Date.now() + Math.random(), msg }]);
  }

  function isBusy() {
    return Boolean(busy || localBusy || loading);
  }

  const filteredConfigs = useMemo(() => {
    return allConfigs.filter((cfg) => {
      if (providerFilter !== "all" && String(cfg.provider).toLowerCase() !== providerFilter) return false;
      if (enabledFilter === "active" && !cfg.enabled) return false;
      if (enabledFilter === "inactive" && cfg.enabled) return false;
      const env = getEnvironment(cfg);
      if (envFilter === "test" && env !== "test") return false;
      if (envFilter === "live" && env !== "live") return false;
      return true;
    });
  }, [allConfigs, providerFilter, enabledFilter, envFilter]);

  const activeCountByProvider = useMemo(() => {
    const m = {};
    gateways.forEach((g) => {
      const provider = String(g.provider || "").toLowerCase();
      m[provider] = (Array.isArray(g.configurations) ? g.configurations : []).filter((c) => c.enabled).length;
    });
    return m;
  }, [gateways]);

  function toggleSelected(key) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function clearSelected() {
    setSelected(new Set());
  }

  function openAdd(provider = "stripe") {
    setInitialProvider(provider);
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(provider, config) {
    setInitialProvider(provider);
    setEditing({ provider, config });
    setModalOpen(true);
  }

  async function saveHandler(provider, payload) {
    setLocalBusy(true);
    try {
      let res;
      if (typeof onConfigure === "function") {
        res = await onConfigure(provider, payload);
      } else {
        res = await updateAdminPaymentGatewayConfigurationExtended(provider, payload);
      }
      setModalOpen(false);
      setEditing(null);
      if (typeof refresh === "function") refresh();
      toast.success("Gateway card saved");
      return res;
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleToggleEnabled(provider, configurationId, nextEnabled) {
    setLocalBusy(true);
    try {
      let res;
      if (typeof onToggleEnabled === "function") {
        res = await onToggleEnabled(provider, configurationId, nextEnabled);
      } else {
        res = await setAdminPaymentGatewayEnabledExtended(provider, nextEnabled, configurationId);
      }
      if (typeof refresh === "function") refresh();
      toast.success(nextEnabled ? "Gateway card enabled" : "Gateway card disabled");
      return res;
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleMakeDefault(provider, configurationId) {
    setLocalBusy(true);
    try {
      const res = await setAdminPaymentGatewayDefault(provider, configurationId);
      if (typeof refresh === "function") refresh();
      toast.success("Default gateway card updated");
      return res;
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleDisconnect(provider, configurationId) {
    setLocalBusy(true);
    try {
      let res;
      if (typeof onDisconnect === "function") {
        res = await onDisconnect(provider, configurationId);
      } else {
        res = await disconnectAdminPaymentGateway(provider, configurationId);
      }
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(`${provider}-${configurationId}`);
        return next;
      });
      if (typeof refresh === "function") refresh();
      toast.success("Gateway card disconnected");
      return res;
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleDefaultCurrencyChange(provider, configurationId, supportedCurrencies, defaultCurrency) {
    setLocalBusy(true);
    try {
      const existing = allConfigs.find((c) => c.provider === provider && getConfigId(c) === configurationId);
      const payload = {
        configurationId,
        name: existing?.name || `${getProviderLabel(provider)} config`,
        supportedCurrencies,
        defaultCurrency,
      };
      await updateAdminPaymentGatewayConfigurationExtended(provider, payload);
      if (typeof refresh === "function") refresh();
      toast.success("Supported currencies updated");
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleBulkEnable(keys) {
    setLocalBusy(true);
    try {
      for (const key of keys) {
        const cfg = allConfigs.find((c) => keyOf(c) === key);
        if (cfg) await setAdminPaymentGatewayEnabledExtended(cfg.provider, true, getConfigId(cfg));
      }
      clearSelected();
      if (typeof refresh === "function") refresh();
      toast.success("Selected gateway cards enabled");
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleBulkDisable(keys) {
    setLocalBusy(true);
    try {
      for (const key of keys) {
        const cfg = allConfigs.find((c) => keyOf(c) === key);
        if (cfg) await setAdminPaymentGatewayEnabledExtended(cfg.provider, false, getConfigId(cfg));
      }
      clearSelected();
      if (typeof refresh === "function") refresh();
      toast.success("Selected gateway cards disabled");
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleBulkDisconnect(keys) {
    setLocalBusy(true);
    try {
      for (const key of keys) {
        const cfg = allConfigs.find((c) => keyOf(c) === key);
        if (cfg && getConfigId(cfg)) await disconnectAdminPaymentGateway(cfg.provider, getConfigId(cfg));
      }
      clearSelected();
      if (typeof refresh === "function") refresh();
      toast.success("Selected gateway cards disconnected");
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleBulkSetPriority(keys, priority) {
    setLocalBusy(true);
    try {
      for (const key of keys) {
        const cfg = allConfigs.find((c) => keyOf(c) === key);
        if (cfg) {
          await updateAdminPaymentGatewayConfigurationExtended(cfg.provider, {
            configurationId: getConfigId(cfg),
            name: cfg.name || `${getProviderLabel(cfg.provider)} config`,
            priority: Number(priority),
          });
        }
      }
      if (typeof refresh === "function") refresh();
      toast.success("Priority updated for selected cards");
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleBulkAddCurrency(keys, currency) {
    setLocalBusy(true);
    try {
      for (const key of keys) {
        const cfg = allConfigs.find((c) => keyOf(c) === key);
        if (cfg) {
          const existing = Array.isArray(cfg.supportedCurrencies) ? [...cfg.supportedCurrencies] : [];
          const next = existing.includes(currency) ? existing : [...existing, currency];
          await updateAdminPaymentGatewayConfigurationExtended(cfg.provider, {
            configurationId: getConfigId(cfg),
            name: cfg.name || `${getProviderLabel(cfg.provider)} config`,
            supportedCurrencies: next,
            defaultCurrency: cfg.defaultCurrency || next[0] || currency,
          });
        }
      }
      if (typeof refresh === "function") refresh();
    } catch (e) {
      pushError(e?.message || String(e));
    } finally {
      setLocalBusy(false);
    }
  }

  const selectedArr = Array.from(selected);
  const displayConfigs = allConfigs.length > 3 ? filteredConfigs : allConfigs;
  const detailConfig = detailKey ? allConfigs.find((cfg) => keyOf(cfg) === detailKey) || null : null;
  function openDetails(cfg) {
    if (cfg) setDetailKey(keyOf(cfg));
  }

  return (
    <SettingsSectionCard
      compact
      icon={<CreditCard className="size-4" />}
      title="Payment"
      subtitle="Connect payment providers, enable a LIVE card, and choose the default card for donations."
    >
      {errors.length > 0 ? (
        <div className="mb-4 space-y-2">
          {errors.map((e) => (
            <Alert key={e.id} variant="destructive">
              <AlertDescription className="flex items-center justify-between gap-3">
                <span>{e.msg}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setErrors((prev) => prev.filter((x) => x.id !== e.id))}
                  aria-label="Dismiss error"
                >
                  <X />
                </Button>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground">Gateway cards</div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {allConfigs.length === 0
              ? "No cards yet"
              : allConfigs.length === 1
                ? "1 card"
                : `Showing ${displayConfigs.length} of ${allConfigs.length} cards`}
          </p>
        </div>
        <Button type="button" onClick={() => openAdd("stripe")} disabled={loading || localBusy} className="gap-2">
          <Plus />
          Add New Gateway Card
        </Button>
      </div>

      {allConfigs.length > 3 ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <AdminSelect
            value={providerFilter}
            onChange={setProviderFilter}
            disabled={loading || localBusy}
            options={[
              { value: "all", label: "All Providers" },
              ...PROVIDERS.map((p) => ({ value: p, label: getProviderLabel(p) })),
            ]}
            ariaLabel="Filter by provider"
            className="w-[160px]"
          />
          <AdminSelect
            value={enabledFilter}
            onChange={setEnabledFilter}
            disabled={loading || localBusy}
            options={[
              { value: "all", label: "Active + Inactive" },
              { value: "active", label: "Active only" },
              { value: "inactive", label: "Inactive only" },
            ]}
            ariaLabel="Filter by enabled state"
            className="w-[160px]"
          />
          <AdminSelect
            value={envFilter}
            onChange={setEnvFilter}
            disabled={loading || localBusy}
            options={[
              { value: "all", label: "Test + Live" },
              { value: "test", label: "Test only" },
              { value: "live", label: "Live only" },
            ]}
            ariaLabel="Filter by environment"
            className="w-[140px]"
          />
        </div>
      ) : null}

      <BulkGatewayActionsToolbar
        selected={selectedArr}
        allConfigs={allConfigs}
        onClear={clearSelected}
        busy={busy || localBusy}
        onBulkEnable={handleBulkEnable}
        onBulkDisable={handleBulkDisable}
        onBulkDisconnect={handleBulkDisconnect}
        onBulkSetPriority={handleBulkSetPriority}
        onBulkAddCurrency={handleBulkAddCurrency}
      />

      <GatewayListTable
        items={displayConfigs}
        loading={loading}
        selected={selected}
        onToggleSelect={toggleSelected}
        onOpen={openDetails}
        emptyTitle={allConfigs.length === 0 ? "No gateway cards yet" : "No gateway cards match the current filters"}
        emptyDescription={
          allConfigs.length === 0
            ? "Add your first Stripe or PayPal gateway card to get started."
            : "Try changing the Provider, Enabled, or Environment filter."
        }
      />

      <Collapsible
        open={fallbackOpen}
        onOpenChange={setFallbackOpen}
        className="mt-4 rounded-lg border"
      >
        <CollapsibleTrigger className="flex w-full items-start justify-between gap-3 p-4 text-left">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
              Cross-Provider Fallback
              <Badge variant="outline">
                {orchestration.allowCrossProviderFallback ? "On" : "Off"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              If the first payment provider fails, the system tries the other provider automatically.
            </p>
          </div>
          <ChevronDown
            className={`mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform ${
              fallbackOpen ? "rotate-180" : ""
            }`}
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-3 border-t p-4">
            <p className="text-xs text-muted-foreground">
              Applies to one-time and recurring donations only.
            </p>
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-medium text-foreground">Allow cross-provider failover</span>
                <span className="text-xs text-muted-foreground">If all gateway cards of the chosen provider are down, the system uses the other provider automatically.</span>
              </div>
              <Switch
                aria-label="Allow cross-provider failover"
                checked={Boolean(orchestration.allowCrossProviderFallback)}
                disabled={orchestrationBusy}
                onCheckedChange={(next) => handleOrchestrationToggle("allowCrossProviderFallback", Boolean(next))}
              />
            </div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-medium text-foreground">Only switch in supported regions</span>
                <span className="text-xs text-muted-foreground">The system switches only when the other provider covers the donor&apos;s country, or is set to all regions.</span>
              </div>
              <Switch
                aria-label="Only switch in supported regions"
                checked={Boolean(orchestration.crossProviderFallbackOnlySameRegion)}
                disabled={orchestrationBusy}
                onCheckedChange={(next) => handleOrchestrationToggle("crossProviderFallbackOnlySameRegion", Boolean(next))}
              />
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Dialog
        open={Boolean(detailConfig)}
        onOpenChange={(open) => {
          if (!open) setDetailKey("");
        }}
      >
        <DialogContent className="grid-cols-1 max-h-[92vh] gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-w-lg">
          <DialogHeader className="border-b px-4 py-3 pr-10">
            <DialogTitle>Gateway card details</DialogTitle>
            <DialogDescription>Manage this card and see its full settings.</DialogDescription>
          </DialogHeader>
          {detailConfig ? (
            <div className="min-w-0 p-4">
              <GatewayCard
                provider={String(detailConfig.provider || "").toLowerCase()}
                config={detailConfig}
                isSelected={false}
                hideSelect
                inSheet
                index={allConfigs.findIndex((cfg) => keyOf(cfg) === detailKey)}
                defaultDetailsOpen
                loading={loading}
                busy={busy || localBusy}
                isDefault={Boolean(detailConfig.isDefault)}
                isLastActiveForProvider={
                  Boolean(detailConfig.enabled) &&
                  (activeCountByProvider[String(detailConfig.provider || "").toLowerCase()] || 0) <= 1
                }
                inFlightAuthChallenges={
                  Array.isArray(detailConfig.inFlightAuthChallenges)
                    ? detailConfig.inFlightAuthChallenges
                    : []
                }
                onToggleEnabled={handleToggleEnabled}
                onEdit={(provider, config) => {
                  setDetailKey("");
                  openEdit(provider, config);
                }}
                onMakeDefault={handleMakeDefault}
                onDisconnect={async (provider, configurationId) => {
                  const res = await handleDisconnect(provider, configurationId);
                  setDetailKey("");
                  return res;
                }}
                onDefaultCurrencyChange={handleDefaultCurrencyChange}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <GatewayCardFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={saveHandler}
        busy={busy || localBusy}
        editing={editing}
        allConfigs={allConfigs}
        initialProvider={initialProvider}
      />
    </SettingsSectionCard>
  );
};

export default PaymentTab;
