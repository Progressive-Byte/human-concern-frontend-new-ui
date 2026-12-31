"use client";

import { Search, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import FinanceMoreFilters from "@/app/admin/components/FinanceMoreFilters";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "nextDueDate:asc", label: "Next due soonest" },
  { value: "nextDueDate:desc", label: "Next due latest" },
  { value: "installmentAmount:desc", label: "Next payment high to low" },
  { value: "scheduleStatus:asc", label: "Status A–Z" },
];

const MORE_SELECT_FILTERS = [
  {
    key: "frequency",
    label: "Frequency",
    options: [
      { value: "", label: "All frequencies" },
      { value: "daily", label: "Daily" },
      { value: "weekly", label: "Weekly" },
      { value: "monthly", label: "Monthly" },
      { value: "yearly", label: "Yearly" },
      { value: "interval", label: "Every few days" },
      { value: "custom", label: "Custom" },
    ],
  },
  {
    key: "nextDue",
    label: "Next payment",
    options: [
      { value: "", label: "Any date" },
      { value: "next7", label: "Next 7 days" },
      { value: "next30", label: "Next 30 days" },
      { value: "late", label: "Late" },
    ],
  },
];

const SchedulesFilters = ({
  q,
  status,
  filters,
  campaigns = [],
  forms = [],
  optionsLoading = false,
  sort = "createdAt",
  order = "desc",
  hasActiveFilters = false,
  onChangeQ,
  onChangeStatus,
  onChangeCampaign,
  onChangeFilters,
  onChangeSort,
  onClearFilters,
}) => {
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
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <div className="relative w-full sm:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(event) => onChangeQ?.(event.target.value)}
            placeholder="Search donor name, email, or form..."
            aria-label="Search recurring payments"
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
            value={filters.campaignId}
            onChange={(next) => onChangeCampaign?.(next)}
            options={[{ value: "", label: "All campaigns" }, ...campaigns]}
            ariaLabel="Campaign"
            disabled={optionsLoading}
            className="h-8 w-full text-xs"
          />
          <AdminSelect
            value={filters.formId}
            onChange={(next) => onChangeFilters?.({ formId: next })}
            options={[{ value: "", label: "All forms" }, ...forms]}
            ariaLabel="Form"
            disabled={optionsLoading}
            className="h-8 w-full text-xs"
          />
          <AdminSelect
            value={sortValue}
            onChange={handleSortChange}
            options={SORT_OPTIONS}
            ariaLabel="Sort recurring payments"
            className="h-8 w-full text-xs"
          />
          {clearButton ? <div className="col-span-2">{clearButton}</div> : null}
        </div>

        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <AdminSelect
            value={status}
            onChange={(next) => onChangeStatus?.(next)}
            options={STATUS_OPTIONS}
            ariaLabel="Status"
            className="h-8 w-[150px]"
          />
          <AdminSelect
            value={filters.campaignId}
            onChange={(next) => onChangeCampaign?.(next)}
            options={[{ value: "", label: "All campaigns" }, ...campaigns]}
            ariaLabel="Campaign"
            disabled={optionsLoading}
            className="h-8 w-[160px]"
          />
          <AdminSelect
            value={filters.formId}
            onChange={(next) => onChangeFilters?.({ formId: next })}
            options={[{ value: "", label: "All forms" }, ...forms]}
            ariaLabel="Form"
            disabled={optionsLoading}
            className="h-8 w-[160px]"
          />
        </div>

        <FinanceMoreFilters values={filters} selectFilters={MORE_SELECT_FILTERS} onChange={onChangeFilters} />

        {clearButton ? <div className="hidden sm:block">{clearButton}</div> : null}
      </div>

      <div className="hidden items-center gap-2 sm:flex">
        <TableColumnPicker tableKey="schedules" columns={getTableColumns("schedules")} />
      </div>
    </div>
  );
};

export default SchedulesFilters;
