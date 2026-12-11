"use client";

import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/helpers";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return "—";
  }
}

function Row({ label, value }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-semibold text-foreground">{value}</div>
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

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <CalendarDays className="size-4 text-muted-foreground" />
          Recurring Details
        </CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-4">
        <div className="grid grid-cols-2 gap-5">
          <Row label="Frequency" value={loading ? "—" : frequency} />
          <Row label="Next Donation Amount" value={loading ? "—" : amount} />
          <Row label="Next Donation Date" value={loading ? "—" : nextDue} />
          <Row label="Donated on This Plan" value={loading ? "—" : totalContributed} />
          <Row label="Payments Made" value={loading ? "—" : paymentsMadeLabel} />
          <Row label="Primary Cause" value={loading ? "—" : String(schedule?.primaryCauseLabel || "—")} />
          <Row label="Created On" value={loading ? "—" : createdAt} />
        </div>
      </CardContent>
    </Card>
  );
};
export default ScheduleDetailsCard;
