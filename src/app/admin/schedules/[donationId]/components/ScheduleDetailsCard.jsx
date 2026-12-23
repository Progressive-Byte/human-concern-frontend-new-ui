"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function formatDate(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

function Field({ label, loading, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">
        {loading ? <Skeleton className="h-4 w-24 rounded-md" /> : children}
      </dd>
    </div>
  );
}

function valueOrUnset(value) {
  if (value === null || value === undefined || value === "") {
    return <span className="font-normal text-muted-foreground">Not set</span>;
  }
  return value;
}

const ScheduleDetailsCard = ({ schedule, stats, loading = false }) => {
  const currency = String(schedule?.currency || "USD");
  const frequency = String(schedule?.frequencyLabel || "");
  const nextAmount = formatCurrency(Number(schedule?.nextDonationAmount ?? 0), currency);
  const planTotal = formatCurrency(Number(schedule?.totalDonationAmount ?? 0), currency);
  const nextDue = formatDate(schedule?.nextDueDate ?? schedule?.nextDonationDate ?? schedule?.nextDonation ?? null);
  const createdAt = formatDate(schedule?.createdAt);
  const recurringId = String(schedule?.donationId || "");
  const s = stats && typeof stats === "object" ? stats : null;
  const totalContributed = s ? formatCurrency(Number(s?.totalContributed ?? 0), currency) : "";
  const paymentsMade = s?.paymentsMade ?? null;
  const installmentCount = s?.installmentCount ?? null;
  const paymentsMadeLabel =
    paymentsMade === null || paymentsMade === undefined
      ? ""
      : installmentCount === null || installmentCount === undefined
        ? String(paymentsMade)
        : `${paymentsMade} / ${installmentCount}`;
  const primaryCause = String(schedule?.primaryCauseLabel || "");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan Details</CardTitle>
        <CardDescription>Plan schedule, next payment, and progress.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="Frequency" loading={loading}>
            {valueOrUnset(frequency)}
          </Field>
          <Field label="Next payment" loading={loading}>
            {nextAmount}
          </Field>
          <Field label="Plan total" loading={loading}>
            {planTotal}
          </Field>
          <Field label="Next due date" loading={loading}>
            {valueOrUnset(nextDue)}
          </Field>
          <Field label="Total donated" loading={loading}>
            {valueOrUnset(totalContributed)}
          </Field>
          <Field label="Payments made" loading={loading}>
            {valueOrUnset(paymentsMadeLabel)}
          </Field>
          <Field label="Primary cause" loading={loading}>
            {valueOrUnset(primaryCause)}
          </Field>
          <Field label="Created on" loading={loading}>
            {valueOrUnset(createdAt)}
          </Field>
          <Field label="Plan ID" loading={loading}>
            {recurringId ? (
              <span className="break-all font-mono text-xs text-muted-foreground">{recurringId}</span>
            ) : (
              <span className="font-normal text-muted-foreground">Not set</span>
            )}
          </Field>
        </dl>
      </CardContent>
    </Card>
  );
};

export default ScheduleDetailsCard;
