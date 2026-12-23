import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import StatusBadge from "@/app/admin/components/StatusBadge";
import AdminSelect from "@/app/admin/components/AdminSelect";
import { formatCurrency, formatDate } from "@/utils/helpers";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

function scheduleTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "active") return "success";
  if (s === "paused") return "warning";
  if (s === "cancelled" || s === "canceled") return "danger";
  if (s === "completed") return "info";
  return "muted";
}

function ScheduleStatusPill({ status }) {
  const s = String(status || "").toLowerCase();
  const label = s ? s.charAt(0).toUpperCase() + s.slice(1) : "—";
  return <StatusBadge tone={scheduleTone(s)}>{label}</StatusBadge>;
}

function SkeletonCard() {
  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-52 rounded-md" />
      </div>
      <div className="space-y-3 px-5 pt-3 pb-5">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
      </div>
    </Card>
  );
}

function MetaItem({ label, value }) {
  if (!value) return null;
  return (
    <span className="text-xs text-muted-foreground">
      {label}: <span className="font-medium text-foreground">{value}</span>
    </span>
  );
}

const DonorSchedulesCard = ({ schedules, loading, refreshing = false, status = "active", onStatusChange, onViewAll }) => {
  if (loading) return <SkeletonCard />;

  const rows = Array.isArray(schedules?.data) ? schedules.data : [];
  const summary = schedules?.summary || null;

  return (
    <Card className="hc-animate-fade-up gap-0 ring-0">
      <CardHeader className="px-5 pt-4 pb-1">
        <CardTitle className="text-base">Recurring Payments</CardTitle>
        <CardAction className="flex flex-wrap items-center justify-end gap-2">
          <AdminSelect
            value={status}
            onChange={(next) => onStatusChange?.(next)}
            options={STATUS_OPTIONS}
            ariaLabel="Recurring payment status"
            className="h-8 w-[135px]"
          />
          <Button variant="secondary" size="sm" onClick={onViewAll} disabled={!onViewAll}>
            View All
          </Button>
        </CardAction>
      </CardHeader>

      {summary ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pt-2 text-xs text-muted-foreground">
          <span>
            Active: <span className="font-medium text-foreground">{summary.activeSchedules ?? 0}</span>
          </span>
          <span>
            Paused: <span className="font-medium text-foreground">{summary.pausedSchedules ?? 0}</span>
          </span>
          <span>
            Cancelled: <span className="font-medium text-foreground">{summary.cancelledSchedules ?? 0}</span>
          </span>
          <span>
            Completed: <span className="font-medium text-foreground">{summary.completedSchedules ?? 0}</span>
          </span>
        </div>
      ) : null}

      {refreshing ? (
        <div className="px-5 pt-3 text-xs text-muted-foreground">Loading…</div>
      ) : null}

      {rows.length === 0 ? (
        <Empty className="border-0 py-8">
          <EmptyDescription>{refreshing ? "Loading recurring payments…" : "No recurring payments found."}</EmptyDescription>
        </Empty>
      ) : (
        <div className={`space-y-3 px-5 pt-3 pb-5 ${refreshing ? "pointer-events-none opacity-50" : ""}`}>
          {rows.map((sch, idx) => {
            const title = String(sch?.fundLabel || sch?.campaignName || "Recurring donation");
            const baseAmount = Number(sch?.baseAmount || 0);
            const nextAmount = sch?.nextAmount ?? sch?.installmentAmount;
            const currency = String(sch?.currency || "USD");
            const designation = sch?.designationCode ? `Designation ${sch.designationCode}` : "";
            const fund = sch?.fundCode ? `Fund ${sch.fundCode}` : "";
            const fundMeta = [fund, designation].filter(Boolean).join(" · ");
            const payment = [sch?.paymentMethod, sch?.paymentMask].filter(Boolean).join(" ").trim();
            const term = [sch?.startDate ? formatDate(sch.startDate) : "", sch?.endDate ? formatDate(sch.endDate) : ""]
              .filter(Boolean)
              .join(" → ");

            const detailId = String(sch?.scheduleId || sch?.donationId || "");
            const href = detailId ? `/admin/schedules/${encodeURIComponent(detailId)}` : null;
            const Wrapper = href ? Link : "div";
            const wrapperProps = href ? { href } : {};

            return (
              <Wrapper
                key={detailId || `${title}-${idx}`}
                {...wrapperProps}
                className="block rounded-lg bg-muted/50 px-4 py-3 transition-colors hover:bg-muted"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">{title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {formatCurrency(baseAmount, currency)} · {sch?.frequencyLabel || "Custom"}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <ScheduleStatusPill status={sch?.scheduleStatus} />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <MetaItem
                    label="Next charge"
                    value={
                      sch?.nextDueDate
                        ? `${formatDate(sch.nextDueDate)}${typeof nextAmount === "number" ? ` · ${formatCurrency(nextAmount, currency)}` : ""}`
                        : "—"
                    }
                  />
                  <MetaItem label="Campaign" value={sch?.campaignName} />
                  <MetaItem label="Form" value={sch?.formName} />
                  <MetaItem label="Fund" value={fundMeta} />
                  <MetaItem label="Payment" value={payment || (sch?.paymentMethod ? "" : "Card on file")} />
                  <MetaItem label="Term" value={term} />
                  <MetaItem
                    label="Installments"
                    value={sch?.installmentCount ? `${sch.paidCount || 0}/${sch.installmentCount} paid` : null}
                  />
                </div>

                {href ? <div className="mt-2 text-right text-xs font-semibold text-foreground">View details →</div> : null}
              </Wrapper>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default DonorSchedulesCard;
