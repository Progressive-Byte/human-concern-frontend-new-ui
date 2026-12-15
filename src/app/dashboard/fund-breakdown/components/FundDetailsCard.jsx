import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

const KNOWN_COLORS = {
  Zakat:              { color: "#047857", bg: "#ECFDF5" },
  Sadaqah:            { color: "#B45309", bg: "#FFF8EC" },
  "Emergency Relief": { color: "#EA3335", bg: "#FFF5F5" },
  Fitrana:            { color: "#1D4ED8", bg: "#EFF6FF" },
  Other:              { color: "#6B7280", bg: "#F3F4F6" },
};
const COLOR_PALETTE = [
  { color: "#047857", bg: "#ECFDF5" },
  { color: "#B45309", bg: "#FFF8EC" },
  { color: "#EA3335", bg: "#FFF5F5" },
  { color: "#1D4ED8", bg: "#EFF6FF" },
  { color: "#6B7280", bg: "#F3F4F6" },
];
function colorFor(label, index) {
  return KNOWN_COLORS[label] || COLOR_PALETTE[index % COLOR_PALETTE.length];
}

function FundDetailItem({ it, idx, hovered, onHover, currency }) {
  const label    = String(it?.label || "").trim() || "—";
  const amount   = Number(it?.amount ?? 0);
  const pct      = Number(it?.percentOfTotal ?? 0);
  const style    = colorFor(label, idx);
  const isHovered = hovered === label;
  const isDimmed  = hovered && !isHovered;

  return (
    <div
      className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3.5 transition-all ${
        isDimmed ? "opacity-45" : "opacity-100"
      } ${isHovered ? "" : "bg-muted/40"}`}
      style={isHovered ? { backgroundColor: style.bg, borderColor: `${style.color}40` } : undefined}
      onMouseEnter={() => onHover(label)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: style.color }} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{pct.toFixed(1)}% of total</p>
        </div>
      </div>
      <p
        className="ml-3 shrink-0 font-semibold text-foreground transition-colors"
        style={isHovered ? { color: style.color } : undefined}
      >
        {formatCurrency(amount, it?.currency || currency)}
      </p>
    </div>
  );
}

export function FundDetailsCard({ loading, items, hovered, onHover, totalDonated, currency }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fund Details</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-lg" />
            ))
          ) : items.length ? (
            items.map((it, idx) => (
              <FundDetailItem
                key={String(it?.causeId || idx)}
                it={it}
                idx={idx}
                hovered={hovered}
                onHover={onHover}
                currency={currency}
              />
            ))
          ) : (
            <div className="py-10 text-center text-sm text-muted-foreground">No data available.</div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t pt-4">
          <p className="font-semibold text-foreground">Total Donated</p>
          <p className="text-lg font-semibold text-foreground">
            {loading ? "—" : formatCurrency(totalDonated, currency)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
