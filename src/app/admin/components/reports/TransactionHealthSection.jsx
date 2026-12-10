"use client";

import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function percent(value) {
  const n = Number(value) || 0;
  return `${(n * 100).toFixed(2)}%`;
}

function HealthTile({ label, value, tone = "default" }) {
  const tones = {
    default: "text-foreground",
    good: "text-emerald-700",
    warn: "text-amber-700",
    bad: "text-destructive",
  };
  return (
    <Card className="min-w-0 gap-0 overflow-hidden p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`hc-kpi-value mt-2 font-semibold ${tones[tone]}`} title={String(value)}>{value}</div>
    </Card>
  );
}

const TransactionHealthSection = ({ data, loading }) => {
  const tx = data?.transactions || {};
  const invoices = data?.invoices || {};
  const currency = data?.currency || "USD";

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Transaction health</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Counts come from payment transactions; invoice status is the donation record.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="hc-kpi-grid">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[104px] rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="hc-kpi-grid">
            <HealthTile label="Successful" value={Number(tx.succeeded || 0).toLocaleString()} tone="good" />
            <HealthTile label="Pending" value={Number(tx.pending || 0).toLocaleString()} tone="warn" />
            <HealthTile label="Failed" value={Number(tx.failed || 0).toLocaleString()} tone="bad" />
            <HealthTile label="Refunded" value={Number(tx.refunded || 0).toLocaleString()} tone="warn" />
          </div>

          <div className="hc-kpi-grid">
            <HealthTile label="Failed-payment rate" value={percent(tx.failedRate)} />
            <HealthTile label="Refund rate" value={percent(tx.refundRate)} />
            <HealthTile
              label="Refunded amount"
              value={formatCurrency(Number(tx.refundedAmount || 0), currency)}
            />
            <HealthTile label="Chargebacks" value="Not tracked" />
          </div>

          <Card className="gap-0 overflow-hidden p-0">
            <div className="border-b px-5 py-3 text-[13px] font-semibold text-foreground">
              Invoices (donations) by status
            </div>
            <div className="hc-kpi-grid px-5 py-4">
              {["succeeded", "pending", "failed", "refunded", "total"].map((key) => (
                <div key={key} className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{key}</div>
                  <div className="hc-kpi-value mt-1 font-semibold text-foreground">
                    {Number(invoices[key] || 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </section>
  );
};

export default TransactionHealthSection;
