"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard, Plus, X } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import GatewayCard from "./gatewayCards/GatewayCard";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import AdminSelect from "@/app/admin/components/AdminSelect";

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

  return (
    <SettingsSectionCard
      icon={<CreditCard className="size-5" />}
      title="Payment"
      subtitle="Configure payment gateways with cards grid orchestration"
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

      <div className="mb-4 rounded-lg border p-4">
        <div className="mb-3 text-sm font-semibold text-foreground">Cross-Provider Fallback</div>
        <p className="mb-3 text-xs text-muted-foreground">
          Applies to one-time and split/recurring donations equally. When off, a donor&apos;s payment fails if their chosen provider has no healthy cards; it never switches to the other provider.
        </p>
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-medium text-foreground">Allow cross-provider failover</span>
              <span className="text-xs text-muted-foreground">If every card of the donor&apos;s provider is unhealthy, retry with the other provider.</span>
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
              <span className="text-sm font-medium text-foreground">Match region tags for cross-provider fallback</span>
              <span className="text-xs text-muted-foreground">Only switch when the alternate provider&apos;s region tags include the donor&apos;s country (or are global).</span>
            </div>
            <Switch
              aria-label="Match region tags for cross-provider fallback"
              checked={Boolean(orchestration.crossProviderFallbackOnlySameRegion)}
              disabled={orchestrationBusy}
              onCheckedChange={(next) => handleOrchestrationToggle("crossProviderFallbackOnlySameRegion", Boolean(next))}
            />
          </div>
        </div>
      </div>

      <div className="mb-4 rounded-lg border p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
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

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => openAdd("stripe")} disabled={loading || localBusy} className="gap-2">
              <Plus />
              Add New Gateway Card
            </Button>
          </div>
        </div>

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
      </div>

      {filteredConfigs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredConfigs.map((cfg, idx) => {
            const provider = String(cfg.provider || "").toLowerCase();
            const key = keyOf(cfg);
            const activeForP = activeCountByProvider[provider] || 0;
            const isLastActive = cfg.enabled && activeForP <= 1;
            return (
              <GatewayCard
                key={key}
                provider={provider}
                config={cfg}
                isSelected={selected.has(key)}
                onToggleSelect={toggleSelected}
                index={idx}
                loading={loading}
                busy={busy || localBusy}
                isDefault={Boolean(cfg.isDefault)}
                isLastActiveForProvider={isLastActive}
                inFlightAuthChallenges={Array.isArray(cfg.inFlightAuthChallenges) ? cfg.inFlightAuthChallenges : []}
                onToggleEnabled={handleToggleEnabled}
                onEdit={openEdit}
                onMakeDefault={handleMakeDefault}
                onDisconnect={handleDisconnect}
                onDefaultCurrencyChange={handleDefaultCurrencyChange}
              />
            );
          })}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : (
        <Card className="gap-0 py-10 text-center">
          <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-muted text-2xl">
            <CreditCard className="size-6" />
          </div>
          <div className="text-sm font-semibold text-foreground">No gateway cards match the current filters</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {allConfigs.length === 0
              ? "Add your first Stripe or PayPal gateway card to get started."
              : "Try changing the Provider, Enabled, or Environment filter."}
          </div>
          {allConfigs.length === 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => openAdd("stripe")} className="gap-1.5">
                <Plus />
                Stripe
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => openAdd("paypal")} className="gap-1.5">
                <Plus />
                PayPal
              </Button>
            </div>
          ) : null}
        </Card>
      )}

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
