"use client";

import { Search, X } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FinanceMoreFilters from "@/app/admin/components/FinanceMoreFilters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "succeeded", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
  { value: "processing", label: "Processing" },
];

const DATE_OPTIONS = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "last30", label: "Last 30 days" },
  { value: "thisMonth", label: "This month" },
  { value: "custom", label: "Custom" },
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "amount:desc", label: "Amount high to low" },
  { value: "amount:asc", label: "Amount low to high" },
  { value: "status:asc", label: "Status A–Z" },
  { value: "status:desc", label: "Status Z–A" },
];

const MORE_SELECT_FILTERS = [
  {
    key: "paymentType",
    label: "Payment type",
    options: [
      { value: "", label: "All types" },
      { value: "one_time", label: "One-time" },
      { value: "recurring", label: "Recurring" },
    ],
  },
  {
    key: "provider",
    label: "Provider",
    options: [
      { value: "", label: "All providers" },
      { value: "stripe", label: "Stripe" },
      { value: "paypal", label: "PayPal" },
      { value: "bank_transfer", label: "Bank transfer" },
    ],
  },
];

const DonationsFilters = ({
  q,
  status,
  datePreset,
  from,
  to,
  campaignId,
  formId,
  moreFilters = {},
  sort = "createdAt",
  order = "desc",
  campaigns = [],
  forms = [],
  campaignsLoading = false,
  hasActiveFilters = false,
  viewControls = null,
  onChangeQ,
  onChangeStatus,
  onChangeDatePreset,
  onChangeFrom,
  onChangeTo,
  onChangeCampaign,
  onChangeForm,
  onChangeMoreFilters,
  onChangeSort,
  onClearFilters,
}) => {
  const preset = String(datePreset || "all");
  const showCustom = preset === "custom";
  const sortValue = `${sort || "createdAt"}:${order || "desc"}`;

  function handleSortChange(value) {
    const [nextSort, nextOrder] = String(value || "createdAt:desc").split(":");
    onChangeSort?.(nextSort || "createdAt", nextOrder || "desc");
  }

  const clearButton = hasActiveFilters ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClearFilters}
      className="h-8 w-full gap-1.5 px-2.5 text-muted-foreground sm:w-auto"
    >
      <X className="size-3.5" />
      Clear filters
    </Button>
  ) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative w-full sm:w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => onChangeQ?.(e.target.value)}
              placeholder="Search donor, email, ID..."
              aria-label="Search transactions"
              className="h-8 pl-9"
            />
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:hidden">
            <AdminSelect
              value={status}
              onChange={(next) => onChangeStatus?.(next)}
              options={STATUS_OPTIONS}
              ariaLabel="Status"
              className="h-8 w-full text-xs"
            />
            <AdminSelect
              value={preset}
              onChange={(next) => onChangeDatePreset?.(next)}
              options={DATE_OPTIONS}
              ariaLabel="Date"
              className="h-8 w-full text-xs"
            />
            <AdminSelect
              value={campaignId}
              onChange={(next) => onChangeCampaign?.(next)}
              options={[{ value: "", label: "All campaigns" }, ...campaigns]}
              ariaLabel="Campaign"
              disabled={campaignsLoading}
              className="h-8 w-full text-xs"
            />
            <AdminSelect
              value={formId}
              onChange={(next) => onChangeForm?.(next)}
              options={[{ value: "", label: "All forms" }, ...forms]}
              ariaLabel="Form"
              disabled={campaignsLoading}
              className="h-8 w-full text-xs"
            />
            <div className="col-span-2">
              <AdminSelect
                value={sortValue}
                onChange={handleSortChange}
                options={SORT_OPTIONS}
                ariaLabel="Sort transactions"
                className="h-8 w-full text-xs"
              />
            </div>
            {clearButton ? <div className="col-span-2">{clearButton}</div> : null}
          </div>

          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <AdminSelect
              value={status}
              onChange={(next) => onChangeStatus?.(next)}
              options={STATUS_OPTIONS}
              ariaLabel="Status"
              className="h-8 w-[130px]"
            />
            <AdminSelect
              value={preset}
              onChange={(next) => onChangeDatePreset?.(next)}
              options={DATE_OPTIONS}
              ariaLabel="Date"
              className="h-8 w-[130px]"
            />
            <AdminSelect
              value={campaignId}
              onChange={(next) => onChangeCampaign?.(next)}
              options={[{ value: "", label: "All campaigns" }, ...campaigns]}
              ariaLabel="Campaign"
              disabled={campaignsLoading}
              className="h-8 w-[160px]"
            />
            <AdminSelect
              value={formId}
              onChange={(next) => onChangeForm?.(next)}
              options={[{ value: "", label: "All forms" }, ...forms]}
              ariaLabel="Form"
              disabled={campaignsLoading}
              className="h-8 w-[160px]"
            />
          </div>

          <FinanceMoreFilters values={moreFilters} selectFilters={MORE_SELECT_FILTERS} onChange={onChangeMoreFilters} />

          {clearButton ? <div className="hidden sm:block">{clearButton}</div> : null}
        </div>

        {viewControls ? <div className="hidden items-center gap-2 sm:flex">{viewControls}</div> : null}
      </div>

      {showCustom ? (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <AdminDatePicker
            value={from}
            onChange={(next) => onChangeFrom?.(next)}
            placeholder="From date"
            ariaLabel="From date"
            className="h-8 w-full sm:w-[170px]"
          />

          <AdminDatePicker
            value={to}
            onChange={(next) => onChangeTo?.(next)}
            placeholder="To date"
            ariaLabel="To date"
            className="h-8 w-full sm:w-[170px]"
          />
        </div>
      ) : null}
    </div>
  );
};

export default DonationsFilters;
