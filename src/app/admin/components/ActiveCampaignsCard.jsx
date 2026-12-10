import ProgressBar from "./ProgressBar";
import { formatCurrency } from "@/utils/helpers";
import { Card } from "@/components/ui/card";

const ActiveCampaignsCard = ({ items = [], currency = "USD" }) => {
  const rows = Array.isArray(items) ? items : [];

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 rounded-2xl border border-solid border-[#E5E7EB] bg-white p-5 shadow-none">
      <div className="mb-4">
        <h2 className="text-[16px] font-semibold text-[#111827]">Active Campaigns</h2>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-solid border-[#E5E7EB] p-8 text-center text-sm text-[#6B7280]">
          No active campaigns found
        </div>
      ) : (
        <div className="space-y-5">
          {rows.map((item) => (
            <div
              key={item?.campaignId || item?.campaignName}
              className="space-y-2 rounded-xl px-3 py-2 -mx-3 transition-colors duration-200 hover:bg-[#F9FAFB]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-[#111827]">
                    {item?.campaignName || "—"}
                  </div>
                </div>
                <div className="hc-admin-accent-text text-[12px] font-semibold">{Number(item?.progressPercent || 0)}%</div>
              </div>

              <ProgressBar value={item?.progressPercent || 0} />

              <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                <div>{formatCurrency(item?.collected || 0, currency)}</div>
                <div>{Number(item?.donorsCount || 0).toLocaleString()} donors</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default ActiveCampaignsCard;
