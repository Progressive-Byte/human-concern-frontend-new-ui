"use client";

import { Mail } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

const NotificationsTab = ({ value, onChange, loading, saving, onSave }) => {
  const v = value || {};

  const rows = [
    { key: "emailEnabled", title: "Notifications enabled", desc: "Master switch for every email and bell alert" },
    { key: "newDonationReceived", title: "New donation received", desc: "Email + bell alert when a donation is confirmed" },
    { key: "highValueDonation", title: "High-value donation", desc: "Bell alert when a donation reaches the amount below" },
    { key: "newDonorRegistration", title: "New donor registration", desc: "Bell alert when a donor account is created" },
    { key: "refundIssued", title: "Refund processed", desc: "Bell alert when a donation is refunded" },
    { key: "failedTransaction", title: "Failed recurring charge", desc: "Bell alert when an installment fails after every retry" },
    { key: "gatewayFailure", title: "Payment gateway failure", desc: "Bell alert when a gateway looks unhealthy (at most once every 6 hours)" },
    { key: "exchangeRateFailure", title: "Exchange rate update failure", desc: "Bell alert when the rate sync fails (at most once every 6 hours)" },
    { key: "campaignGoalReached", title: "Campaign goal reached", desc: "Bell alert when a form's collected total reaches its goal" },
    { key: "weeklySummaryReport", title: "Weekly summary report", desc: "Not wired yet" },
  ];

  const thresholdValue = Number.isFinite(Number(v.highValueDonationAmount))
    ? Number(v.highValueDonationAmount)
    : 1000;

  return (
    <SettingsSectionCard
      icon={<Mail className="size-5" />}
      title="Email & Alert Notifications"
      subtitle="Configure email notifications and admin bell alerts"
    >
      <div className="space-y-5">
        {rows.map((r) => (
          <div key={r.key} className="flex items-center justify-between gap-6 border-b pb-5 last:border-b-0 last:pb-0">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">{r.title}</div>
              {r.desc ? <div className="mt-1 text-xs text-muted-foreground">{r.desc}</div> : null}
            </div>
            <Switch
              aria-label={r.title}
              checked={Boolean(v[r.key])}
              disabled={loading}
              onCheckedChange={(next) => onChange?.((prev) => ({ ...(prev || {}), [r.key]: Boolean(next) }))}
            />
          </div>
        ))}

        <div className="flex items-center justify-between gap-6">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground">High-value threshold (USD)</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Donations at or above this amount raise the bell alert. Use 0 to disable it.
            </div>
          </div>
          <Input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            aria-label="High-value threshold (USD)"
            value={thresholdValue}
            onChange={(e) => {
              const raw = e.target.value;
              const parsed = raw === "" ? 0 : Number(raw);
              const next = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
              onChange?.((prev) => ({ ...(prev || {}), highValueDonationAmount: next }));
            }}
            disabled={loading}
            className="w-32 shrink-0 text-right"
          />
        </div>
      </div>

      <div className="mt-6">
        <Button onClick={onSave} disabled={saving || loading}>
          Save Changes
        </Button>
      </div>
    </SettingsSectionCard>
  );
};
export default NotificationsTab;
