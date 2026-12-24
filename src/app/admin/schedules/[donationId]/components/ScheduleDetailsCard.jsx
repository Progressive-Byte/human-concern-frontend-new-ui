"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatCurrency } from "@/utils/helpers";
import CopyIdButton from "./CopyIdButton";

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
  const openEnded = schedule?.openEnded === true;
  const planTotal = formatCurrency(Number(schedule?.totalDonationAmount ?? 0), currency);
  const createdAt = formatDate(schedule?.createdAt);
  const recurringId = String(schedule?.donationId || "");
  const s = stats && typeof stats === "object" ? stats : null;
  const totalContributed = s ? formatCurrency(Number(s?.totalContributed ?? 0), currency) : "";
  const paymentsMade = s?.paymentsMade ?? null;
  const installmentCount = s?.installmentCount ?? null;
  const paymentsMadeLabel =
    paymentsMade === null || paymentsMade === undefined
      ? ""
      : openEnded || installmentCount === null || installmentCount === undefined
        ? String(paymentsMade)
        : `${paymentsMade} / ${installmentCount}`;


  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Recurring Details</CardTitle>
        <CardDescription>Total, progress, and reference.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {!openEnded ? (
            <Field label="Total amount" loading={loading}>
              {planTotal}
            </Field>
          ) : null}
          <Field label="Paid so far" loading={loading}>
            {valueOrUnset(totalContributed)}
          </Field>
          <Field label="Payments made" loading={loading}>
            {valueOrUnset(paymentsMadeLabel)}
          </Field>
          <Field label="Created on" loading={loading}>
            {valueOrUnset(createdAt)}
          </Field>
          <Field label="Recurring ID" loading={loading}>
            {recurringId ? (
              <div className="flex min-w-0 items-center gap-1">
                <TooltipProvider delay={100}>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span className="break-all font-mono text-xs text-muted-foreground">
                          {recurringId}
                        </span>
                      }
                    />
                    <TooltipContent>{recurringId}</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <CopyIdButton value={recurringId} label="recurring ID" />
              </div>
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
