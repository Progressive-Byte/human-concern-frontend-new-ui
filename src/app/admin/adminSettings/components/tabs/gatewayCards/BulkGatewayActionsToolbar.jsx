"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Plus, Trash2 } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { getProviderLabel } from "./constants";

const CURRENCIES = ["USD","EUR","GBP","CAD","AUD","AED","SAR","INR","CHF","HKD","SGD","JPY","NZD","CNY","MYR","THB","EGP","TRY","NGN","KES"];

const BulkGatewayActionsToolbar = ({
  selected,
  allConfigs = [],
  onClear,
  busy,
  onBulkEnable,
  onBulkDisable,
  onBulkDisconnect,
  onBulkSetPriority,
  onBulkAddCurrency,
}) => {
  const [priorityValue, setPriorityValue] = useState(50);
  const [currencyValue, setCurrencyValue] = useState("AED");
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const count = Array.isArray(selected) ? selected.length : 0;
  const byProvider = {};
  selected.forEach((key) => {
    const cfg = allConfigs.find((c) => `${c.provider}-${String(c.configurationId || c.id || c._id)}` === key);
    const p = String(cfg?.provider || "");
    byProvider[p] = (byProvider[p] || 0) + 1;
  });

  if (count === 0) return null;

  function handleDisconnectConfirm() {
    setConfirmDisconnect(false);
    onBulkDisconnect?.(selected);
  }

  return (
    <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex size-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700">
            <CheckCircle2 className="size-4" />
          </div>
          <div className="text-sm font-semibold text-amber-900">
            {count} gateway card{count === 1 ? "" : "s"} selected
          </div>
          {Object.keys(byProvider).length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {Object.entries(byProvider).map(([p, n]) => (
                <Badge key={p} variant="outline" className="border-amber-200 bg-white text-amber-800">
                  {getProviderLabel(p)} × {n}
                </Badge>
              ))}
            </div>
          ) : null}
          <Button variant="link" size="sm" className="h-auto p-0 text-amber-800" onClick={onClear}>
            Clear
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => onBulkEnable?.(selected)}>
            <CheckCircle2 />
            Enable selected
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => onBulkDisable?.(selected)}>
            <Ban />
            Disable selected
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-destructive"
            disabled={busy}
            onClick={() => setConfirmDisconnect(true)}
          >
            <Trash2 />
            Disconnect all selected
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-amber-200 pt-3">
        <div className="text-xs font-semibold text-amber-900">Bulk Actions</div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-amber-800">Bulk set priority (0-100)</span>
          <Slider
            value={[Number(priorityValue)]}
            onValueChange={(next) => setPriorityValue(Number(Array.isArray(next) ? next[0] : next))}
            min={0}
            max={100}
            className="w-28"
            disabled={busy}
          />
          <Input
            type="number"
            min={0}
            max={100}
            value={Number(priorityValue)}
            onChange={(e) => setPriorityValue(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
            className="w-16 text-right text-xs"
          />
          <Button size="sm" disabled={busy} onClick={() => onBulkSetPriority?.(selected, Number(priorityValue))}>
            Apply priority {priorityValue}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-amber-800">Add currency to all selected</span>
          <AdminSelect
            value={currencyValue}
            onChange={setCurrencyValue}
            options={CURRENCIES.map((code) => ({ value: code, label: code }))}
            className="w-24"
            ariaLabel="Currency to add"
          />
          <Button size="sm" disabled={busy} onClick={() => onBulkAddCurrency?.(selected, currencyValue)} className="gap-1">
            <Plus />
            {currencyValue}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDisconnect}
        title={`Disconnect ${count} configuration${count === 1 ? "" : "s"}?`}
        description={`This will permanently remove credentials for ${count} selected gateway card${count === 1 ? "" : "s"}. In-flight auth challenges may be interrupted. This action cannot be undone.`}
        confirmText={busy ? "Disconnecting..." : `Disconnect ${count} card${count === 1 ? "" : "s"}`}
        loading={busy}
        onClose={() => {
          if (!busy) setConfirmDisconnect(false);
        }}
        onConfirm={handleDisconnectConfirm}
      />
    </div>
  );
};

export default BulkGatewayActionsToolbar;
