import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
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

function plural(count, word) {
  return `${count} ${word}${Number(count) === 1 ? "" : "s"}`;
}

function StatTile({ label, value, hint }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg bg-muted/50 px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="hc-kpi-value mt-1.5 font-semibold text-foreground">{value}</div>
      {hint ? <div className="mt-1.5 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0">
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
  const completedSchedules = toNumber(pick(stats?.completedSchedules, schedulesSummary?.completedSchedules));
  const totalSchedules = activeSchedules + pausedSchedules + cancelledSchedules + completedSchedules;

  const tiles = [];
  if (lifetime > 0 || paidReceipts > 0) {
    tiles.push({ label: "Lifetime Donated", value: formatCurrency(lifetime), hint: plural(paidReceipts, "paid payment") });
  }
  if (oneTimeCount > 0 || oneTimeTotal > 0) {
    tiles.push({ label: "One-time Total", value: formatCurrency(oneTimeTotal), hint: plural(oneTimeCount, "payment") });
  }
  if (recurringCollected > 0) {
    tiles.push({ label: "Recurring Collected", value: formatCurrency(recurringCollected), hint: "Charged so far" });
  }
  if (recurringCommitted > 0) {
    tiles.push({ label: "Recurring Committed", value: formatCurrency(recurringCommitted), hint: "Full schedule value" });
  }
  if (averageGift > 0) tiles.push({ label: "Average Donation", value: formatCurrency(averageGift) });
  if (largest > 0) tiles.push({ label: "Largest Donation", value: formatCurrency(largest) });
  if (refundCount > 0 || refundTotal > 0) {
    tiles.push({ label: "Refunded", value: formatCurrency(refundTotal), hint: plural(refundCount, "refund") });
  }
  if (totalSchedules > 0) {
    tiles.push({
      label: "Schedules",
      value: activeSchedules,
      hint: `${pausedSchedules} paused · ${cancelledSchedules} cancelled`,
    });
  }

  return (
    <Card className="hc-animate-fade-up gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-base">Giving Summary</CardTitle>
        <CardAction className="text-sm text-muted-foreground">All amounts in USD</CardAction>
      </CardHeader>
      <div className="border-t" />

      {tiles.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>No giving activity yet.</EmptyDescription>
        </Empty>
      ) : (
        <>
          <CardContent className="px-5 py-4">
            <div className="hc-kpi-grid">
              {tiles.map((tile) => (
                <StatTile key={tile.label} label={tile.label} value={tile.value} hint={tile.hint} />
              ))}
            </div>
          </CardContent>
          {firstDonationAt || lastDonationAt ? (
            <>
              <div className="border-t" />
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 text-sm text-muted-foreground">
                {firstDonationAt ? (
                  <span>
                    First donation: <span className="font-medium text-foreground">{formatDate(firstDonationAt)}</span>
                  </span>
                ) : null}
                {lastDonationAt ? (
                  <span>
                    Last donation: <span className="font-medium text-foreground">{formatDate(lastDonationAt)}</span>
                  </span>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      )}
    </Card>
  );
};

export default DonorGivingSummaryCard;
