import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/helpers";

/**
 * Compact renderer for donation add-ons.
 *
 * The API returns add-ons as `[{ addOnId, name, amount, inputValues }]` on
 * donations and transactions. Renders nothing when there are none, so it is safe
 * to drop into any existing row/card without layout changes.
 */
export function AddOnList({ addons, currency = "USD", className = "", max = 0, tone = "light" }) {
  const list = (Array.isArray(addons) ? addons : []).filter(
    (a) => a && (String(a?.name || "").trim() || Number(a?.amount || 0) > 0),
  );
  if (!list.length) return null;

  // Intl throws on an empty/invalid currency, so fall back defensively.
  const cur = typeof currency === "string" && /^[A-Za-z]{3}$/.test(currency.trim())
    ? currency.trim().toUpperCase()
    : "USD";

  const shown = max > 0 ? list.slice(0, max) : list;
  const hiddenCount = list.length - shown.length;

  const chipClass =
    tone === "dark"
      ? "border-0 bg-white/10 text-white/90"
      : "border-0 bg-muted text-muted-foreground";

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()}>
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Add-ons</span>
      {shown.map((a, idx) => {
        const name = String(a?.name || "").trim() || "Add-on";
        const amount = Number(a?.amount || 0);
        return (
          <Badge
            key={String(a?.addOnId || "") || `addon-${idx}`}
            variant="outline"
            className={`gap-1 font-medium ${chipClass}`}
          >
            <span className="max-w-[160px] truncate">{name}</span>
            {amount > 0 ? <span className="opacity-70">· {formatCurrency(amount, cur)}</span> : null}
          </Badge>
        );
      })}
      {hiddenCount > 0 ? (
        <Badge variant="outline" className={`font-medium ${chipClass}`}>
          +{hiddenCount} more
        </Badge>
      ) : null}
    </div>
  );
}

export default AddOnList;
