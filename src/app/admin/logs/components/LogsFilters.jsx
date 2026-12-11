"use client";

import AdminDatePicker from "@/app/admin/components/AdminDatePicker";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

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
    <Card className="hc-animate-fade-up gap-0 p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="md:col-span-2">
          <Field>
            <FieldLabel htmlFor="log-search">Search</FieldLabel>
            <Input
              id="log-search"
              value={q}
              onChange={(e) => onChangeQ?.(e.target.value)}
              placeholder="Search action, actor email, target, request id, ip..."
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="log-action-prefix">Action Prefix</FieldLabel>
          <Input
            id="log-action-prefix"
            value={actionPrefix}
            onChange={(e) => onChangeActionPrefix?.(e.target.value)}
            placeholder='e.g. "campaigns."'
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="log-actor-email">Actor Email</FieldLabel>
          <Input
            id="log-actor-email"
            value={actorEmail}
            onChange={(e) => onChangeActorEmail?.(e.target.value)}
            placeholder="e.g. admin@site.com"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="log-from">From</FieldLabel>
          <AdminDatePicker
            id="log-from"
            value={fromDate}
            onChange={(next) => onChangeFromDate?.(next)}
            maxDate={toDate}
            placeholder="Select date"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="log-to">To</FieldLabel>
          <AdminDatePicker
            id="log-to"
            value={toDate}
            onChange={(next) => onChangeToDate?.(next)}
            minDate={fromDate}
            placeholder="Select date"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="log-sort">Sort</FieldLabel>
          <AdminSelect
            id="log-sort"
            value={sort}
            onChange={(next) => onChangeSort?.(next)}
            options={[
              { value: "-createdAt", label: "Newest" },
              { value: "createdAt", label: "Oldest" },
            ]}
            className="w-full"
          />
        </Field>

        <Field>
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
            className="w-full"
          />
        </Field>

        <div className="flex items-end">
          <Button variant="outline" className="w-full" onClick={onClear}>
            Clear Filters
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default LogsFilters;
