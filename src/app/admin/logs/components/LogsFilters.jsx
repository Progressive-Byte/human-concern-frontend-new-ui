"use client";

import { Search } from "lucide-react";
import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import TableColumnPicker from "@/app/admin/components/TableColumnPicker";
import { getTableColumns } from "@/app/admin/components/tableColumnConfigs";

const LogsFilters = ({
  q,
  actionPrefix,
  actorEmail,
  fromDate,
  toDate,
  sort,
  limit,
  onChangeQ,
  onChangeActionPrefix,
  onChangeActorEmail,
  onChangeFromDate,
  onChangeToDate,
  onChangeSort,
  onChangeLimit,
  onClear,
}) => {
  return (
    <div className="space-y-3">
      <div className="relative w-full sm:w-[300px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="log-search"
          value={q}
          onChange={(e) => onChangeQ?.(e.target.value)}
          placeholder="Search action, actor, target, request id, ip..."
          aria-label="Search logs"
          className="h-10 pl-9"
        />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <Field className="w-full sm:w-[170px]">
          <FieldLabel htmlFor="log-action-prefix">Action Prefix</FieldLabel>
          <Input
            id="log-action-prefix"
            value={actionPrefix}
            onChange={(e) => onChangeActionPrefix?.(e.target.value)}
            placeholder='e.g. "campaigns."'
            className="h-8"
          />
        </Field>

        <Field className="w-full sm:w-[190px]">
          <FieldLabel htmlFor="log-actor-email">Actor Email</FieldLabel>
          <Input
            id="log-actor-email"
            value={actorEmail}
            onChange={(e) => onChangeActorEmail?.(e.target.value)}
            placeholder="admin@site.com"
            className="h-8"
          />
        </Field>

        <Field className="w-full sm:w-[150px]">
          <FieldLabel htmlFor="log-from">From</FieldLabel>
          <AdminDatePicker
            id="log-from"
            value={fromDate}
            onChange={(next) => onChangeFromDate?.(next)}
            maxDate={toDate}
            placeholder="Select date"
          />
        </Field>

        <Field className="w-full sm:w-[150px]">
          <FieldLabel htmlFor="log-to">To</FieldLabel>
          <AdminDatePicker
            id="log-to"
            value={toDate}
            onChange={(next) => onChangeToDate?.(next)}
            minDate={fromDate}
            placeholder="Select date"
          />
        </Field>

        <Field className="w-full sm:w-[130px]">
          <FieldLabel htmlFor="log-sort">Sort</FieldLabel>
          <AdminSelect
            id="log-sort"
            value={sort}
            onChange={(next) => onChangeSort?.(next)}
            options={[
              { value: "-createdAt", label: "Newest" },
              { value: "createdAt", label: "Oldest" },
            ]}
            className="h-8 w-full"
          />
        </Field>

        <Field className="w-full sm:w-[100px]">
          <FieldLabel htmlFor="log-limit">Limit</FieldLabel>
          <AdminSelect
            id="log-limit"
            value={String(limit || "20")}
            onChange={(next) => onChangeLimit?.(next)}
            options={[
              { value: "20", label: "20" },
              { value: "50", label: "50" },
              { value: "100", label: "100" },
            ]}
            className="h-8 w-full"
          />
        </Field>

        <Button variant="outline" className="h-8" onClick={onClear}>
          Clear Filters
        </Button>

        <TableColumnPicker tableKey="logs" columns={getTableColumns("logs")} className="ml-auto" />
      </div>
    </div>
  );
};

export default LogsFilters;