import Link from "next/link";
import { formatCurrency } from "@/utils/helpers";
import ProgressBar from "@/app/admin/components/ProgressBar";
import StatusPill from "./StatusPill";
import CampaignsPagination from "./CampaignsPagination";
import CampaignRowActions from "./CampaignRowActions";

function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function SkeletonRows() {
  return (
    <div className="space-y-3 px-5 py-4">
      <div className="h-10 animate-pulse rounded-lg bg-[#F3F4F6]" />
      <div className="h-10 animate-pulse rounded-lg bg-[#F3F4F6]" />
      <div className="h-10 animate-pulse rounded-lg bg-[#F3F4F6]" />
      <div className="h-10 animate-pulse rounded-lg bg-[#F3F4F6]" />
    </div>
  );
}

const CampaignsTable = ({
  items,
  currency = "USD",
  loading,
  pagination,
  onPrevPage,
  onNextPage,
  onEdit,
  onRefresh,
}) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <section className="hc-animate-fade-up hc-hover-lift rounded-2xl border border-solid border-[#E5E7EB] bg-white">
      <div className="px-5 py-4">
        <h2 className="text-[18px] font-semibold text-[#111827]">All Campaigns</h2>
      </div>

      <div className="border-t border-[#F3F4F6]" />

      {loading ? (
        <SkeletonRows />
      ) : rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-[#6B7280]">No campaigns found</div>
      ) : (
        <div className="hc-table-scroll">
          <table className="min-w-[1250px] w-full border-collapse">
            <thead>
              <tr className="text-left text-[12px] font-medium text-[#6B7280]">
                <th className="px-5 py-3">Campaign</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Goal</th>
                <th className="py-3 pr-4">Form Goal</th>
                <th className="py-3 pr-4">Raised</th>
                <th className="py-3 pr-4">Progress</th>
                <th className="py-3 pr-4">Donors</th>
                <th className="py-3 pr-4">Published</th>
                <th className="py-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="text-[13px] text-[#111827]">
              {rows.map((item) => {
                const percent = item?.progressPercent;
                const showPercent = percent === null || percent === undefined ? null : Number(percent);
                const publishedAt = item?.publishedAt;
                // Each campaign is formatted in its own currency; one CAD campaign must not relabel USD ones.
                const rowCurrency = String(item?.currency || currency || "USD");

                return (
                  <tr
                    key={item?.id || item?.slug || item?.name}
                    className="border-t border-[#F3F4F6] transition-colors duration-200 hover:bg-[#F9FAFB]"
                  >
                    <td className="px-5 py-4 align-top">
                      <Link
                        href={`/admin/campaigns/${item?.id}`}
                        className="cursor-pointer font-medium text-[#111827] transition hover:text-red-700 hover:underline decoration-red-500"
                      >
                        {item?.name || "—"}
                      </Link>
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPill status={item?.status} />
                        {item?.ended ? (
                          <span className="inline-flex rounded-full bg-[#111827] px-2.5 py-1 text-[11px] font-semibold text-white">
                            Ended
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-4 pr-4 align-top">
                      {item?.goalAmount === null || item?.goalAmount === undefined || Number(item.goalAmount) <= 0 ? (
                        <span className="text-[#6B7280]">No target set</span>
                      ) : (
                        formatCurrency(item.goalAmount, rowCurrency)
                      )}
                    </td>
                    <td className="py-4 pr-4 align-top">
                      {item?.formGoal === null || item?.formGoal === undefined || Number(item.formGoal) <= 0 ? (
                        <span className="text-[#6B7280]">No target set</span>
                      ) : (
                        formatCurrency(item.formGoal, rowCurrency)
                      )}
                    </td>
                    <td className="py-4 pr-4 align-top">{formatCurrency(item?.raisedAmount || 0, rowCurrency)}</td>
                    <td className="py-4 pr-4 align-top">
                      {showPercent === null || Number.isNaN(showPercent) ? (
                        <span className="text-[#6B7280]">—</span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-[140px]">
                            <ProgressBar value={showPercent} />
                          </div>
                          <div className="hc-admin-accent-text text-[12px] font-semibold">{showPercent}%</div>
                        </div>
                      )}
                    </td>
                    <td className="py-4 pr-4 align-top">{Number(item?.donorsCount || 0).toLocaleString()}</td>
                    <td className="py-4 pr-4 align-top">{formatDateTime(publishedAt)}</td>
                    <td className="py-4 pr-5 align-top text-right">
                      <CampaignRowActions item={item} onEdit={onEdit} onRefresh={onRefresh} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination ? (
        <CampaignsPagination pagination={pagination} onPrev={onPrevPage} onNext={onNextPage} />
      ) : null}
    </section>
  );
}
export default CampaignsTable;
