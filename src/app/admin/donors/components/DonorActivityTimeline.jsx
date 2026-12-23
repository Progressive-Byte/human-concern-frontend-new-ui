import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-44 rounded-md" />
      </div>
      <div className="border-t" />
      <div className="space-y-3 px-5 py-4">
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorActivityTimeline = ({ activity, loading, onViewAll }) => {
  if (loading) return <SkeletonCard />;

  const rows = Array.isArray(activity?.data) ? activity.data : [];

  return (
    <Card className="hc-animate-fade-up gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="text-base">Activity Timeline</CardTitle>
        <CardAction>
          <Button variant="secondary" size="sm" onClick={onViewAll} disabled={!onViewAll}>
            View All
          </Button>
        </CardAction>
      </CardHeader>
      <div className="border-t" />

      {rows.length === 0 ? (
        <Empty className="border-0 py-10">
          <EmptyDescription>No activity yet.</EmptyDescription>
        </Empty>
      ) : (
        <CardContent className="px-5 py-4">
          <div className="space-y-4">
            {rows.map((ev, idx) => {
              const summary = String(ev?.summary || ev?.description || ev?.message || "Activity");
              const ts = ev?.at || ev?.timestamp || ev?.createdAt || ev?.time || null;
              const meta = ev?.meta && typeof ev.meta === "object" ? ev.meta : null;
              const formName = typeof meta?.formName === "string" ? meta.formName : "";
              const amount = meta?.amount ?? ev?.amount;
              const currency = String(meta?.currency || ev?.currency || "USD");
              const showAmount = typeof amount === "number" && Number.isFinite(amount);
              return (
                <div key={`${idx}-${summary}`} className="flex items-start gap-3">
                  <div className="mt-3 flex size-3 shrink-0 items-center justify-center">
                    <span className="size-2.5 rounded-full bg-foreground" />
                  </div>
                  <div className="min-w-0 flex-1 rounded-lg bg-muted/50 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 break-words text-sm font-semibold text-foreground">{summary}</div>
                      <div className="shrink-0 text-xs text-muted-foreground">{formatDateTime(ts)}</div>
                    </div>
                    {formName ? <div className="mt-1 text-xs text-muted-foreground">{formName}</div> : null}
                    {showAmount ? (
                      <div className="mt-1 text-xs font-semibold text-foreground">{formatCurrency(amount, currency)}</div>
                    ) : null}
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
export default DonorActivityTimeline;
