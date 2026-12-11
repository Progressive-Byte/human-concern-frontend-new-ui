"use client";

import { useState } from "react";
import { ArrowRightLeft, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import SettingsSectionCard from "../SettingsSectionCard";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { SUPPORTED_FORM_CURRENCY_OPTIONS } from "@/utils/currencies";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const SETTINGS_EXCHANGE_RATE_OPTIONS = SUPPORTED_FORM_CURRENCY_OPTIONS.filter((option) => option.code !== "USD");

function updateRateRow(list, index, patch) {
  return list.map((item, itemIndex) => (itemIndex === index ? { ...(item || {}), ...(patch || {}) } : item));
}

const ExchangeRatesTab = ({ value, onChange, loading, saving, syncing, onSave, onSync }) => {
  const rates = Array.isArray(value) ? value : [];
  const [confirmOpen, setConfirmOpen] = useState(false);

  function setRate(index, patch) {
    onChange?.(updateRateRow(rates, index, patch));
  }

  function addRate() {
    onChange?.([...(rates || []), { currency: "", rate: "" }]);
  }

  function removeRate(index) {
    onChange?.(rates.filter((_, itemIndex) => itemIndex !== index));
  }

  async function handleSyncConfirm() {
    await onSync?.();
    setConfirmOpen(false);
  }

  return (
    <SettingsSectionCard
      icon={<ArrowRightLeft className="size-5" />}
      title="Exchange Rates"
      subtitle="Add multiple currencies and the rate value to store for each one"
    >
      <div className="space-y-3">
        {rates.length ? (
          rates.map((item, index) => {
            const rate = item || {};
            return (
              <div
                key={rate.id || `${rate.currency || "currency"}-${index}`}
                className="grid grid-cols-1 gap-3 rounded-lg border p-4 md:grid-cols-[1fr_1fr_auto]"
              >
                <Field>
                  <FieldLabel htmlFor={`exchange-currency-${index}`}>Currency</FieldLabel>
                  <AdminSelect
                    id={`exchange-currency-${index}`}
                    value={String(rate.currency || "")}
                    onChange={(next) => setRate(index, { currency: next })}
                    disabled={loading || syncing}
                    options={[
                      { value: "", label: "Select currency" },
                      ...SETTINGS_EXCHANGE_RATE_OPTIONS.map((option) => ({
                        value: option.code,
                        label: option.label,
                      })),
                    ]}
                    className="w-full"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor={`exchange-rate-${index}`}>Exchange Rate</FieldLabel>
                  <Input
                    id={`exchange-rate-${index}`}
                    type="text"
                    inputMode="decimal"
                    value={String(rate.rate ?? "")}
                    onChange={(e) => setRate(index, { rate: e.target.value })}
                    placeholder="e.g. 3.6725"
                    disabled={loading || syncing}
                  />
                </Field>

                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeRate(index)}
                    disabled={loading || syncing}
                    aria-label="Remove exchange rate"
                    className="w-full md:w-9"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            );
          })
        ) : (
          <Empty className="border-0 py-6">
            <EmptyDescription>No exchange rates added.</EmptyDescription>
          </Empty>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="button" variant="outline" onClick={addRate} disabled={loading || syncing} className="gap-2">
            <Plus />
            Add Rate
          </Button>

          <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)} disabled={loading || syncing} className="gap-2">
            <RefreshCw />
            {syncing ? "Syncing..." : "Sync Now"}
          </Button>

          <Button type="button" onClick={onSave} disabled={saving || loading || syncing} className="gap-2">
            <Save />
            Save Changes
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Sync Exchange Rates?"
        description="Manually entered rates will not be replaced. This will sync the latest available exchange-rate data and then refresh this list."
        confirmText={syncing ? "Syncing..." : "Sync Now"}
        loading={syncing}
        onClose={() => {
          if (!syncing) setConfirmOpen(false);
        }}
        onConfirm={handleSyncConfirm}
      />
    </SettingsSectionCard>
  );
};

export default ExchangeRatesTab;
