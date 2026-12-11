import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-44 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-10 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorCausesCard = ({ causes, loading, onViewAll }) => {
  if (loading) return <SkeletonCard />;

  const rows = Array.isArray(causes?.data) ? causes.data : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Donation by Cause</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onViewAll} disabled={!onViewAll}>
            View All
          </Button>
        </CardAction>
      </CardHeader>
      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>No cause totals yet.</EmptyDescription>
        </Empty>
      ) : (
        <CardContent className="px-5 py-4">
          <div className="space-y-3">
            {rows.slice(0, 6).map((item, idx) => {
              const name = String(item?.cause?.name || item?.causeName || "—");
              const totalDonated = Number(item?.totalDonated || 0);
              const donationCount = Number(item?.donationCount || 0);
              return (
                <div key={`${name}-${idx}`} className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">{name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{donationCount} donations</div>
                  </div>
                  <div className="shrink-0 text-sm font-semibold text-foreground">
                    {formatCurrency(totalDonated, item?.currency || "USD")}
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
export default DonorCausesCard;
