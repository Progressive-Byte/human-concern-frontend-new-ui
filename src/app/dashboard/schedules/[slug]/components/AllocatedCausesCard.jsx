import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

const causeBadgeStyles = {
  Zakat:     "border-emerald-200 bg-emerald-50 text-emerald-700",
  Sadaqah:   "border-amber-200 bg-amber-50 text-amber-700",
  Emergency: "border-red-200 bg-red-50 text-red-700",
  Fitrana:   "border-blue-200 bg-blue-50 text-blue-700",
};

export function AllocatedCausesCard({ loading, allocated, currency, perLabel }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Allocated Causes</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-12 w-full rounded-lg" />
        ) : allocated.length ? (
          <div className="space-y-2">
            {allocated.map((c, idx) => {
              const label = String(c?.label || "").trim() || "—";
              const amount = Number(c?.amount ?? 0);
              const cur = String(c?.currency || currency);
              return (
                <div
                  key={String(c?.causeId || idx)}
                  className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-3"
                >
                  <Badge variant="outline" className={causeBadgeStyles[label] ?? "bg-muted text-muted-foreground"}>
                    {label}
                  </Badge>
                  <span className="text-sm font-semibold text-foreground">
                    {formatCurrency(amount, cur)}&nbsp;/&nbsp;{perLabel}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-sm text-muted-foreground">No causes available.</div>
        )}
      </CardContent>
    </Card>
  );
}
