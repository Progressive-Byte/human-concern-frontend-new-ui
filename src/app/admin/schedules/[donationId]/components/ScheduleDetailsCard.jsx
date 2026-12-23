"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/helpers";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

const ScheduleDetailsCard = ({ schedule, stats, loading = false }) => {
  const currency = String(schedule?.currency || "USD");
  const frequency = String(schedule?.frequencyLabel || "—");
  const amount = formatCurrency(Number(schedule?.nextDonationAmount ?? 0), currency);
  const nextDue = formatDate(schedule?.nextDueDate ?? schedule?.nextDonationDate ?? schedule?.nextDonation ?? null);
  const createdAt = formatDate(schedule?.createdAt);
  const s = stats && typeof stats === "object" ? stats : null;
  const totalContributed = s ? formatCurrency(Number(s?.totalContributed ?? 0), currency) : "—";
  const paymentsMade = s?.paymentsMade ?? null;
  const installmentCount = s?.installmentCount ?? null;
  const paymentsMadeLabel =
    paymentsMade === null || paymentsMade === undefined
      ? "—"
      : installmentCount === null || installmentCount === undefined
        ? String(paymentsMade)
        : `${paymentsMade} / ${installmentCount}`;
  const primaryCause = String(schedule?.primaryCauseLabel || "—");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recurring Details</CardTitle>
        <CardDescription>Plan schedule, next payment, and progress.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="Frequency">{loading ? "—" : frequency}</Field>
          <Field label="Next Donation Amount">{loading ? "—" : amount}</Field>
          <Field label="Next Donation Date">{loading ? "—" : nextDue}</Field>
          <Field label="Donated on This Plan">{loading ? "—" : totalContributed}</Field>
          <Field label="Payments Made">{loading ? "—" : paymentsMadeLabel}</Field>
          <Field label="Primary Cause">{loading ? "—" : primaryCause}</Field>
          <Field label="Created On">{loading ? "—" : createdAt}</Field>
        </dl>
      </CardContent>
    </Card>
  );
};

export default ScheduleDetailsCard;
