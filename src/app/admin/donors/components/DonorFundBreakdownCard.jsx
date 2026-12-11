import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-40 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorFundBreakdownCard = ({ breakdown, loading }) => {
  if (loading) return <SkeletonCard />;

  const rows = Array.isArray(breakdown?.funds) ? breakdown.funds : [];
  const total = Number(breakdown?.summary?.totalAmountUsd || 0);

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Cause Code Breakdown</CardTitle>
        <CardAction className="text-sm text-muted-foreground">{formatCurrency(total, "USD")}</CardAction>
      </CardHeader>
      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>No fund totals yet.</EmptyDescription>
        </Empty>
      ) : (
        <CardContent className="px-5 py-4">
          <div className="space-y-3">
            {rows.map((row, idx) => {
              const causeNames = Array.isArray(row.labels) ? row.labels.filter(Boolean).join(", ") : "";
              return (
                <div
                  key={`${row.fundCode || "unassigned"}-${row.currency || ""}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {row.fundCode ? `Cause ${row.fundCode}` : "Unassigned"}
                    </div>
                    <div className="mt-1 truncate text-xs text-muted-foreground">
                      {causeNames || `${row.payments || 0} payments`}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold text-foreground">{formatCurrency(row.amount, row.currency || "USD")}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{row.payments || 0} payments</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default DonorFundBreakdownCard;
