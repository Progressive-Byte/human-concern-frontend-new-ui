import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function BreakdownList({ title, rows, emptyText, idKey }) {
  return (
    <div>
      <div className="px-5 pt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</div>
      {rows.length === 0 ? (
        <Empty className="border-0 py-6">
          <EmptyDescription>{emptyText}</EmptyDescription>
        </Empty>
      ) : (
        <div className="space-y-3 px-5 py-4">
          {rows.map((row, idx) => (
            <div
              key={`${row[idKey] || row.name || "row"}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-foreground">{row.name || "Unassigned"}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {row.donationCount || 0} donations · {row.payments || 0} payments
                </div>
              </div>
              <div className="shrink-0 text-sm font-semibold text-foreground">
                {formatCurrency(row.amount, row.currency || "USD")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-52 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorCampaignFormBreakdownCard = ({ breakdown, loading }) => {
  if (loading) return <SkeletonCard />;

  const campaigns = Array.isArray(breakdown?.campaigns) ? breakdown.campaigns : [];
  const forms = Array.isArray(breakdown?.forms) ? breakdown.forms : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-lg">Campaign &amp; Form Breakdown</CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="p-0">
        <BreakdownList title="By campaign" rows={campaigns} emptyText="No campaign totals yet." idKey="campaignId" />
        <Separator />
        <BreakdownList title="By form" rows={forms} emptyText="No form totals yet." idKey="formId" />
      </CardContent>
    </Card>
  );
};

export default DonorCampaignFormBreakdownCard;
