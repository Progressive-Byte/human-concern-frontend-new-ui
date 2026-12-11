import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate } from "@/utils/helpers";

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pick(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null) return value;
  }
  return null;
}

function StatTile({ label, value, hint }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg bg-muted/50 px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="hc-kpi-value mt-1.5 font-semibold text-foreground" title={String(value)}>{value}</div>
      {hint ? <div className="mt-1.5 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-40 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="hc-kpi-grid px-5 py-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-[74px] rounded-lg" />
        ))}
      </div>
    </Card>
  );
}

const DonorGivingSummaryCard = ({ donor, stats, schedulesSummary, loading }) => {
  if (loading) return <SkeletonCard />;

  const lifetime = toNumber(pick(stats?.lifetimeAmountUsd, stats?.totalDonated, donor?.totalDonated));
  const paidReceipts = toNumber(pick(stats?.paidReceiptCount, stats?.donationCount, donor?.donationCount));
  const oneTimeTotal = toNumber(stats?.oneTimeTotalUsd);
  const oneTimeCount = toNumber(stats?.oneTimeCount);
  const recurringCollected = toNumber(stats?.recurringCollectedUsd);
  const recurringCommitted = toNumber(stats?.recurringCommittedUsd);
  const averageGift = toNumber(pick(stats?.averageGiftUsd, stats?.avgDonation, donor?.averageDonation));
  const largest = toNumber(stats?.largestDonationUsd);
  const refundTotal = toNumber(stats?.refundTotalUsd);
  const refundCount = toNumber(stats?.refundCount);
  const firstDonationAt = pick(stats?.firstDonationAt, donor?.firstDonationAt);
  const lastDonationAt = pick(stats?.lastDonationAt, donor?.lastDonationAt);

  const activeSchedules = toNumber(pick(stats?.activeSchedules, schedulesSummary?.activeSchedules));
  const pausedSchedules = toNumber(pick(stats?.pausedSchedules, schedulesSummary?.pausedSchedules));
  const cancelledSchedules = toNumber(pick(stats?.cancelledSchedules, schedulesSummary?.cancelledSchedules));

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Giving Summary</CardTitle>
        <CardAction className="text-sm text-muted-foreground">All amounts in USD</CardAction>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="px-5 py-4">
        <div className="hc-kpi-grid">
          <StatTile label="Lifetime Donated" value={formatCurrency(lifetime)} hint={`${paidReceipts} paid receipts`} />
          <StatTile label="One-time Total" value={formatCurrency(oneTimeTotal)} hint={`${oneTimeCount} receipts`} />
          <StatTile label="Recurring Collected" value={formatCurrency(recurringCollected)} hint="Charged so far" />
          <StatTile label="Recurring Committed" value={formatCurrency(recurringCommitted)} hint="Full schedule value" />
          <StatTile label="Average Donation" value={formatCurrency(averageGift)} />
          <StatTile label="Largest Donation" value={formatCurrency(largest)} />
          <StatTile
            label="Refunded"
            value={formatCurrency(refundTotal)}
            hint={refundCount > 0 ? `${refundCount} refund${refundCount === 1 ? "" : "s"}` : "None"}
          />
          <StatTile label="Schedules" value={activeSchedules} hint={`${pausedSchedules} paused · ${cancelledSchedules} cancelled`} />
        </div>
      </CardContent>

      <div className="border-t" />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 text-sm text-muted-foreground">
        <span>
          First donation: <span className="font-medium text-foreground">{firstDonationAt ? formatDate(firstDonationAt) : "—"}</span>
        </span>
        <span>
          Last donation: <span className="font-medium text-foreground">{lastDonationAt ? formatDate(lastDonationAt) : "—"}</span>
        </span>
      </div>
    </Card>
  );
};

export default DonorGivingSummaryCard;
