import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/helpers";

const DONUT_R      = 75;
const DONUT_STROKE = 30;
const DONUT_C      = 2 * Math.PI * DONUT_R;

export function DistributionOverviewCard({ loading, segments, hovered, onHover, totalAllocated, currency }) {
  const active = hovered ? segments.find((s) => s.label === hovered) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribution Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 200 200"
            className="size-48 md:size-56"
            onMouseLeave={() => onHover(null)}
          >
            <circle
              cx="100" cy="100" r={DONUT_R}
              fill="none"
              className="stroke-muted"
              strokeWidth={DONUT_STROKE}
            />

            <g transform="rotate(-90 100 100)">
              {!loading && segments.map((s) => {
                const isActive = hovered === s.label;
                const isDimmed = hovered && !isActive;
                return (
                  <circle
                    key={s.label}
                    cx="100" cy="100" r={DONUT_R}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isActive ? DONUT_STROKE + 7 : DONUT_STROKE}
                    strokeDasharray={`${s.arc} ${DONUT_C}`}
                    strokeDashoffset={-s.offset}
                    strokeLinecap="butt"
                    opacity={isDimmed ? 0.25 : 1}
                    className="cursor-pointer transition-[stroke-width,opacity] duration-200"
                    onMouseEnter={() => onHover(s.label)}
                  />
                );
              })}
            </g>

            {active ? (
              <>
                <text x="100" y="93" textAnchor="middle" style={{ fill: active.color }} className="text-base font-bold">
                  {formatCurrency(active.amount, currency)}
                </text>
                <text x="100" y="108" textAnchor="middle" style={{ fill: active.color }} className="text-[10px] font-semibold">
                  {active.pctText}%
                </text>
                <text x="100" y="121" textAnchor="middle" className="fill-muted-foreground text-[9px]">
                  {active.label}
                </text>
              </>
            ) : (
              <>
                <text x="100" y="96" textAnchor="middle" className="fill-foreground text-lg font-bold">
                  {loading ? "—" : formatCurrency(totalAllocated, currency)}
                </text>
                <text x="100" y="113" textAnchor="middle" className="fill-muted-foreground text-[10px]">
                  {loading ? "Loading" : "Total Allocated"}
                </text>
              </>
            )}
          </svg>

          <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2">
            {loading ? (
              <Skeleton className="h-5 w-44 rounded" />
            ) : (
              segments.map((f) => {
                const isHovered = hovered === f.label;
                return (
                  <span
                    key={f.label}
                    className={`inline-flex cursor-pointer items-center gap-1.5 text-xs transition-opacity ${
                      hovered && !isHovered ? "opacity-35" : "opacity-100"
                    }`}
                    onMouseEnter={() => onHover(f.label)}
                    onMouseLeave={() => onHover(null)}
                  >
                    <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: f.color }} />
                    <span
                      className={isHovered ? "font-semibold" : "font-normal text-foreground"}
                      style={isHovered ? { color: f.color } : undefined}
                    >
                      {f.label}
                    </span>
                  </span>
                );
              })
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
