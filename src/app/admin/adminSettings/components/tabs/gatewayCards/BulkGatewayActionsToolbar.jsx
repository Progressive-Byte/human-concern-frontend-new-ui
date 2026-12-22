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
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{count} selected</Badge>
        {Object.keys(byProvider).length > 0 ? (
          Object.entries(byProvider).map(([p, n]) => (
            <Badge key={p} variant="outline" className="font-normal">
              {getProviderLabel(p)} × {n}
            </Badge>
          ))
        ) : null}
        <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground" onClick={onClear}>
          Clear
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => onBulkEnable?.(selected)}>
          <CheckCircle2 />
          Enable
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => onBulkDisable?.(selected)}>
          <Ban />
          Disable
        </Button>
        <Button
          variant="destructive"
          size="sm"
          className="gap-1.5"
          disabled={busy}
          onClick={() => setConfirmDisconnect(true)}
        >
          <Trash2 />
          Disconnect
        </Button>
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
