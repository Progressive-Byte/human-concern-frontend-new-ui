"use client";

import { OrchestrationStatusBadge } from "@/components/common/OrchestrationStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { stickyCellClass, stickyHeadClass } from "@/app/admin/components/AdminTableParts";
import { formatCurrency } from "@/utils/helpers";
import ReconciliationPagination from "./ReconciliationPagination";
import ReconciliationRowActions from "./ReconciliationRowActions";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    return d.toLocaleString("en-US", {
      month: "numeric",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

function formatDuration(msOrSec) {
  if (msOrSec === undefined || msOrSec === null || msOrSec === "") return "—";
  let total = Number(msOrSec);
  if (!Number.isFinite(total) || total < 0) return "—";
  if (total > 86400 * 1000) total = total / 1000;
  if (total < 1 && msOrSec < 1000) total = msOrSec * 1000;

  const totalSeconds = Math.max(0, Math.floor(total));
  const hh = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function ProviderIconBadge({ provider }) {
  const p = String(provider || "").toLowerCase();
  let label = p ? p.charAt(0).toUpperCase() + p.slice(1) : "—";
  let bgClass = "bg-[#F3F4F6] text-[#111827]";

  if (p === "stripe") {
    label = "S";
    bgClass = "bg-[#635BFF]/10 text-[#635BFF]";
  } else if (p === "paypal") {
    label = "PP";
    bgClass = "bg-[#0070BA]/10 text-[#0070BA]";
  } else if (p === "braintree") {
    label = "BT";
    bgClass = "bg-[#4F3085]/10 text-[#4F3085]";
  } else if (p === "adyen") {
    label = "A";
    bgClass = "bg-[#0AB1E0]/10 text-[#0AB1E0]";
  } else if (p === "checkout") {
    label = "C";
    bgClass = "bg-[#7B61FF]/10 text-[#7B61FF]";
  }

  return (
    <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${bgClass}`} title={provider}>
      {label}
    </span>
  );
}

function StatSide({ total, count, currency, label }) {
  const amount = Number(total || 0);
  const n = Number(count || 0);
  return (
    <div className="min-w-[120px]">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">{label}</div>
      <div className="mt-0.5 text-[13px] font-semibold text-[#111827]">
        {formatCurrency(amount, currency)}
      </div>
      <div className="text-[12px] text-[#6B7280]">{n} txns</div>
    </div>
  );
}

const ReconciliationTable = ({
  items = [],
  loading = false,
  pagination = null,
  onPrevPage,
  onNextPage,
  onPageChange,
  onPageSizeChange,
  onRerun,
  onDownload,
}) => {
  const rows = Array.isArray(items) ? items : [];
  const total = Number(pagination?.total || rows.length || 0);

  if (loading && rows.length === 0) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
        <Skeleton className="h-11 w-full rounded-md" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold text-foreground">All Reports ({total})</h2>

      <div className="w-full overflow-x-auto overflow-y-hidden">
        <table className="w-full min-w-[1400px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left text-xs font-semibold text-foreground">
              <th className="h-11 px-4">Date Run</th>
              <th className="h-11 px-4">Provider</th>
              <th className="h-11 px-4">Config ID</th>
              <th className="h-11 px-4">Status</th>
              <th className="h-11 px-4">Provider Side</th>
              <th className="h-11 px-4">Local Side</th>
              <th className="h-11 px-4">Matched</th>
              <th className="h-11 px-4">Mismatches</th>
              <th className="h-11 px-4">Duration</th>
              <th className={stickyHeadClass("h-11", "w-[230px] min-w-[230px] max-w-[230px]")}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="h-[240px] px-4 py-0 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <p className="text-base font-semibold text-foreground">No reconciliation reports found</p>
                    <p className="mt-1 text-sm text-muted-foreground">No reports match these filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const id = String(r?.id || r?.reportId || "");
                const startedAt = r?.startedAt || r?.createdAt || null;
                const provider = String(r?.provider || "");
                const configId = String(r?.gatewayConfigurationId || r?.configId || "default");
                const status = String(r?.status || "");
                const currency = String(r?.currency || r?.providerCurrency || "USD");
                const providerTotal = r?.provider?.total ?? r?.providerTotal ?? 0;
                const providerCount = r?.provider?.count ?? r?.providerCount ?? 0;
                const localTotal = r?.local?.total ?? r?.localTotal ?? 0;
                const localCount = r?.local?.count ?? r?.localCount ?? 0;
                const matchedCount = Number(r?.matchedCount ?? r?.matched ?? 0);
                const mismatchesTotal = Number(
                  r?.mismatchesTotal ??
                  r?.mismatchCount ??
                  r?.discrepanciesTotal ??
                  (r?.stats ? Number(r.stats.mismatchesTotal) : 0)
                );
                const duration = r?.durationMs ?? r?.duration ?? r?.durationSec ?? null;

                return (
                  <tr
                    key={id || `${idx}-${provider}-${startedAt || ""}`}
                    className="border-b transition-colors duration-200 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{formatDateTime(startedAt)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <ProviderIconBadge provider={provider} />
                        <span className="font-medium capitalize text-foreground">
                          {provider || "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground">
                        {configId}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <OrchestrationStatusBadge type="recon" value={status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatSide total={providerTotal} count={providerCount} currency={currency} label="Provider" />
                    </td>
                    <td className="px-4 py-3">
                      <StatSide total={localTotal} count={localCount} currency={currency} label="Local" />
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        {matchedCount} matched
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {mismatchesTotal > 0 ? (
                        <span className="inline-flex items-center rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                          {mismatchesTotal} issues
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                          0
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatDuration(duration)}
                      </span>
                    </td>
                    <td className={stickyCellClass("h-14", "w-[230px] min-w-[230px] max-w-[230px]")}>
                      <ReconciliationRowActions
                        reportId={id}
                        report={r}
                        onRerun={() => onRerun?.(r)}
                        onDownload={() => onDownload?.(r)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <ReconciliationPagination
        pagination={pagination}
        onPrev={onPrevPage}
        onNext={onNextPage}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        disabled={loading}
      />
    </div>
  );
};

export default ReconciliationTable;
