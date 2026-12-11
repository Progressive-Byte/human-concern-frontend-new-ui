"use client";

import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { RECON_STATUS } from "@/utils/errorMaps";

const PROVIDER_OPTIONS = [
  { value: "", label: "All Providers" },
  { value: "stripe", label: "Stripe" },
  { value: "paypal", label: "PayPal" },
  { value: "braintree", label: "Braintree" },
  { value: "adyen", label: "Adyen" },
  { value: "checkout", label: "Checkout.com" },
];

function toggleInArray(arr, value) {
  const a = Array.isArray(arr) ? [...arr] : [];
  const idx = a.indexOf(value);
  if (idx >= 0) a.splice(idx, 1);
  else a.push(value);
  return a;
}

const ReconciliationFilters = ({
  provider,
  statuses,
  limit,
  dateFrom,
  dateTo,
  onChangeProvider,
  onChangeStatuses,
  onChangeLimit,
  onChangeDateFrom,
  onChangeDateTo,
}) => {
  const currentStatuses = Array.isArray(statuses) ? statuses : [];

  return (
    <div className="flex flex-wrap items-end gap-2">
      <AdminSelect
        value={provider || ""}
        onChange={(next) => onChangeProvider?.(next)}
        options={PROVIDER_OPTIONS}
        ariaLabel="Filter by provider"
        className="h-8 w-full sm:w-[170px]"
      />

      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(RECON_STATUS).map(([key, entry]) => {
            const active = currentStatuses.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeStatuses?.(toggleInArray(currentStatuses, key))}
                className={`inline-flex h-8 items-center rounded-md border px-2.5 text-[11px] font-semibold transition ${
                  active
                    ? `border-transparent ${entry.className}`
                    : "border-border bg-background text-muted-foreground hover:bg-muted/60"
                }`}
              >
                {entry.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-end gap-2">
        <AdminDatePicker
          value={dateFrom}
          onChange={(next) => onChangeDateFrom?.(next)}
          maxDate={dateTo}
          placeholder="From"
          ariaLabel="From date"
          className="h-8 w-[150px]"
        />
        <span className="pb-2 text-xs text-muted-foreground">→</span>
        <AdminDatePicker
          value={dateTo}
          onChange={(next) => onChangeDateTo?.(next)}
          minDate={dateFrom}
          placeholder="To"
          ariaLabel="To date"
          className="h-8 w-[150px]"
        />
      </div>

      <AdminSelect
        value={String(limit || "20")}
        onChange={(next) => onChangeLimit?.(next)}
        options={[
          { value: "10", label: "10 / page" },
          { value: "20", label: "20 / page" },
          { value: "50", label: "50 / page" },
          { value: "100", label: "100 / page" },
        ]}
        ariaLabel="Rows per page"
        className="h-8 w-full sm:w-[130px]"
      />
    </div>
  );
};

export default ReconciliationFilters;
