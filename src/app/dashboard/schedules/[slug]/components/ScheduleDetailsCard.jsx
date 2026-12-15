import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";
import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";

const CHALLENGE_STATUSES = [
  "requires_action",
  "pending_retry_scheduled",
  "retriable_but_waiting_donor_action",
  "permanently_failed_max_retries",
  "pending_bank_transfer_manual_match",
];

function classifyStatusKey(key) {
  const k = String(key || "").trim().toLowerCase();
  if (!k) return "";
  if (k.includes("requires_action")) return "requires_action";
  if (k.includes("pending_retry")) return "pending_retry_scheduled";
  if (k.includes("retriable_but_waiting") || k.includes("waiting_donor")) return "retriable_but_waiting_donor_action";
  if (k.includes("permanently_failed") || k.includes("max_retries")) return "permanently_failed_max_retries";
  if (k.includes("bank_transfer") || k.includes("manual_match")) return "pending_bank_transfer_manual_match";
  if (CHALLENGE_STATUSES.includes(k)) return k;
  return "";
}

function StatusDisplay({ statusLabel, statusKey }) {
  const challengeCategory = classifyStatusKey(statusKey);
  if (challengeCategory) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <OrchestrationStatusBadge type="challenge" value={challengeCategory} />
        {statusLabel && statusLabel.toLowerCase().replace(/\s+/g, "_") !== challengeCategory && (
          <span className="text-xs text-muted-foreground">({statusLabel})</span>
        )}
      </div>
    );
  }
  const rawLower = String(statusLabel || "").trim().toLowerCase().replace(/\s+/g, "_");
  const rawCategory = classifyStatusKey(rawLower);
  if (rawCategory) {
    return <OrchestrationStatusBadge type="challenge" value={rawCategory} />;
  }
  return <span className="text-sm font-medium text-foreground">{statusLabel || "—"}</span>;
}

function Detail({ label, value, valueClass = "text-sm font-medium text-foreground" }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className={`mt-1 ${valueClass}`}>{value}</div>
    </div>
  );
}

export function ScheduleDetailsCard({ loading, statusLabel, statusKey, frequency, nextDonationAmount, nextDate, totalDonated, startedAt, currency }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule Details</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <Detail label="Status" value={<StatusDisplay statusLabel={statusLabel} statusKey={statusKey} />} />
            <Detail label="Frequency" value={frequency} />
            <Detail
              label="Next Donation Amount"
              value={formatCurrency(nextDonationAmount, currency)}
              valueClass="text-2xl font-semibold text-foreground"
            />
            <Detail label="Next Donation" value={nextDate} />
            <Detail label="Donated on This Plan" value={formatCurrency(totalDonated, currency)} />
            <Detail label="Created On" value={startedAt} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
