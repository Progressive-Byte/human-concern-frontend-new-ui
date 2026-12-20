"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getProviderLabel } from "./constants";

const BulkGatewayActionsToolbar = ({
  selected,
  allConfigs = [],
  onClear,
  busy,
  onBulkEnable,
  onBulkDisable,
  onBulkDisconnect,
}) => {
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
