"use client";

import { Search, X } from "lucide-react";
import AdminSelect from "@/app/admin/components/AdminSelect";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";
import FilterSelectPill from "@/app/admin/finance/analytics/FilterSelectPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DonorsMoreFilters from "./DonorsMoreFilters";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Suspended" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "user", label: "Registered" },
  { value: "guest", label: "Guest" },
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest donors" },
  { value: "createdAt:asc", label: "Oldest donors" },
  { value: "totalDonated:desc", label: "Total donated high to low" },
  { value: "totalDonated:asc", label: "Total donated low to high" },
  { value: "lastDonationAt:desc", label: "Last donation newest" },
  { value: "lastDonationAt:asc", label: "Last donation oldest" },
];

const DonorsFilters = ({
  q,
  status,
  type,
  campaignId = "",
  formId = "",
  sort = "createdAt",
  order = "desc",
  campaigns = [],
  forms = [],
  campaignsLoading = false,
  moreFilters,
  hasActiveFilters = false,
  onChangeQ,
  onChangeStatus,
  onChangeType,
  onChangeCampaign,
  onChangeForm,
  onChangeMoreFilters,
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
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <div className="relative w-full sm:w-[280px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(event) => onChangeQ?.(event.target.value)}
            placeholder="Search by name or email..."
            aria-label="Search donors"
            className="h-8 pl-9"
          />
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:hidden">
          <FilterSelectPill
            label="Status"
            value={status}
            onChange={(next) => onChangeStatus?.(next)}
            options={STATUS_OPTIONS}
            className="w-full justify-start text-xs [&>*:last-child]:ml-auto"
          />
          <FilterSelectPill
            label="Type"
            value={type || ""}
            onChange={(next) => onChangeType?.(next)}
            options={TYPE_OPTIONS}
            className="w-full justify-start text-xs [&>*:last-child]:ml-auto"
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
          <div className={hasActiveFilters ? "" : "col-span-2"}>
            <AdminSelect
              value={sortValue}
              onChange={handleSortChange}
              options={SORT_OPTIONS}
              ariaLabel="Sort donors"
              className="h-8 w-full text-xs"
            />
          </div>
          {clearButton ? <div>{clearButton}</div> : null}
        </div>

        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <FilterSelectPill
            label="Status"
            value={status}
            onChange={(next) => onChangeStatus?.(next)}
            options={STATUS_OPTIONS}
          />

          <FilterSelectPill
            label="Type"
            value={type || ""}
            onChange={(next) => onChangeType?.(next)}
            options={TYPE_OPTIONS}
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

        <DonorsMoreFilters values={moreFilters} onChange={onChangeMoreFilters} />

        {clearButton ? <div className="hidden sm:block">{clearButton}</div> : null}
      </div>

      <div className="hidden shrink-0 items-center gap-2 sm:flex">
        <TableColumnPicker tableKey="donors" columns={getTableColumns("donors")} />
      </div>
    </div>
  );
};

export default DonorsFilters;
