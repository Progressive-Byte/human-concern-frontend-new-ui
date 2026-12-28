"use client";

import { ArrowRight } from "lucide-react";
import { formatCurrency, formatDate } from "@/utils/helpers";
import ProgressBar from "@/app/admin/components/ProgressBar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function Metric({ label, value, hint, sub, className = "" }) {
  return (
    <div className={`min-w-0 ${className}`.trim()}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 break-words text-sm font-semibold tabular-nums text-foreground">{value}</div>
      {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
      {sub ? <div className="mt-1">{sub}</div> : null}
    </div>
  );
}

function GroupCard({ title, children }) {
  return (
    <Card className="hc-animate-fade-up gap-0 p-4 ring-0">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="mt-3 space-y-3">{children}</div>
    </Card>
  );
}

const CampaignSummaryCards = ({ data, loading, onManageForms, description = "" }) => {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[132px] rounded-xl" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-[170px] rounded-xl" />
          <Skeleton className="h-[170px] rounded-xl" />
          <Skeleton className="h-[170px] rounded-xl" />
        </div>
      </div>
    );
  }
  if (!data) return null;

  const s = data.summary || {};
  const campaign = data.campaign || {};
  const currency = data.currency || "USD";
  const money = (v) => formatCurrency(Number(v || 0), currency);
  const collectedParts = Array.isArray(data.collectedByCurrency)
    ? data.collectedByCurrency.filter((part) => Number(part?.amount || 0) !== 0)
    : [];
  const hasGoal = s.goal !== null && s.goal !== undefined;
  const percent = Number(s.percentAchieved || 0);
  const startLabel = campaign.startAt ? formatDate(campaign.startAt) : "Not set";
  const endLabel = campaign.endAt ? formatDate(campaign.endAt) : "Ongoing";
  const campaignDescription = String(description || campaign.description || "").trim();

  return (
    <div className="space-y-4">
      <Card className="hc-animate-fade-up gap-0 p-5 ring-0">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Amount raised</p>
            {collectedParts.length > 0 ? (
              <div className="mt-1 flex flex-col gap-0.5">
                {collectedParts.map((part, index) => (
                  <p
                    key={`${part.currency}-${index}`}
                    className="break-words text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl"
                  >
                    {formatCurrency(Number(part.amount || 0), part.currency || currency)}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {money(s.collected)}
              </p>
            )}
            <p className="mt-1 text-sm text-muted-foreground">
              {hasGoal ? `of ${money(s.goal)} campaign goal · ${percent}% achieved` : "No campaign goal set"}
            </p>
            {hasGoal ? (
              <div className="mt-3 max-w-md">
                <ProgressBar value={percent} />
              </div>
            ) : null}
          </div>

          <div className="grid shrink-0 grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <Metric
              label="Campaign Goal"
              value={hasGoal ? money(s.goal) : "No goal set"}
              className="hidden sm:block"
            />
            <Metric
              label="Remaining"
              value={
                !hasGoal
                  ? "No goal set"
                  : Number(s.remaining) <= 0
                    ? "Goal reached"
                    : money(s.remaining)
              }
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GroupCard title="Giving">
          <Metric label="Total Scheduled" value={money(s.committed)} hint="Includes future recurring payments" />
          <Metric
            label="One-time"
            value={money(s.oneTime?.amount)}
            hint={`${Number(s.oneTime?.count || 0).toLocaleString()} one-time donations`}
          />
          <Metric
            label="Recurring"
            value={money(s.recurring?.amount)}
            hint={`${Number(s.recurring?.count || 0).toLocaleString()} recurring donations`}
          />
          <Metric label="Average Donation" value={money(s.averageGift)} />
        </GroupCard>

        <GroupCard title="Audience">
          <Metric label="Paid Donations" value={Number(s.donationCount || 0).toLocaleString()} />
          <Metric
            label="Donors"
            value={Number(s.donorCount || 0).toLocaleString()}
            hint={`${Number(s.newDonors || 0).toLocaleString()} new · ${Number(s.returningDonors || 0).toLocaleString()} returning`}
          />
          <Metric
            label="Active Recurring Payments"
            value={Number(s.activeSubscriptions || 0).toLocaleString()}
          />
        </GroupCard>

        <GroupCard title="Campaign Details">
          <Metric label="Start" value={startLabel} />
          <Metric label="End" value={endLabel} />
          <Metric
            label="Forms"
            value={Number(campaign.formCount || 0).toLocaleString()}
            sub={
              onManageForms ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-1 h-8 gap-1 px-2.5 text-xs"
                  onClick={onManageForms}
                >
                  Manage forms
                  <ArrowRight className="size-3" />
                </Button>
              ) : null
            }
          />
          {campaignDescription ? (
            <div>
              <div className="text-xs text-muted-foreground">Description</div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{campaignDescription}</p>
            </div>
          ) : null}
        </GroupCard>
      </div>
    </div>
  );
};

export default CampaignSummaryCards;
