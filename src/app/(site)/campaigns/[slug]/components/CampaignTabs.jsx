"use client";

import { useState } from "react";
import { CircleCheckIcon } from "@/components/common/SvgIcon";
import { siteUrl } from "@/utils/constants";
import { sanitizeHtml } from "@/utils/richText";

const CampaignTabs = ({ campaign }) => {
  const [activeTab, setActiveTab] = useState("About");
  const updates = campaign.updates ?? [];
  const tabs = updates.length > 0 ? ["About", "Updates", "Donors"] : ["About", "Donors"];

  return (
    <div>
      {/* Tab bar */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-gray-200 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-2.5 text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === tab
                ? "text-[#383838] border-b-2 border-[#383838] -mb-px"
                : "text-[#AEAEAE] hover:text-[#737373]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* About */}
      {activeTab === "About" && (
        <div className="space-y-6 sm:space-y-8">
          {campaign.description && (
            <div
              className="hc-rich-text text-[15px] sm:text-[17px] text-[#383838] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(campaign.description) }}
            />
          )}

          {campaign.objectives?.length > 0 && (
            <div>
              <h3 className="text-lg sm:text-[20px] font-bold text-[#383838] mb-3 sm:mb-4">Campaign Objectives</h3>
              <ul className="flex flex-col gap-2.5">
                {campaign.objectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm sm:text-[16px] text-[#383838]">
                    <span className="shrink-0 mt-0.5">{CircleCheckIcon}</span>
                    <span className="min-w-0">{typeof obj === "string" ? obj : obj.name ?? ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {campaign.causes?.length > 0 && (
            <div>
              <h3 className="text-lg sm:text-[20px] font-bold text-[#383838] mb-3 sm:mb-4">Supported Funds</h3>
              <div className="flex flex-wrap gap-2">
                {campaign.causes.map((cause) => (
                  <span
                    key={cause.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border whitespace-nowrap ${
                      cause.zakatEligible
                        ? "bg-[#E6F9F0] text-[#065F46] border-[#A7F3D0]"
                        : "bg-[#F6F6F6] text-[#383838] border-[#E0E0E0]"
                    }`}
                  >
                    {cause.name}
                    {cause.zakatEligible && (
                      <span className="text-[10px] text-[#10B981] font-semibold">ZAKAT</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Updates */}
      {activeTab === "Updates" && (
        <ul className="flex flex-col gap-6 sm:gap-8">
          {updates.map((update) => (
            <li key={update.id} className="border-b border-[#EBEBEB] pb-6 sm:pb-8 last:border-b-0">
              <p className="text-[13px] text-[#737373]">
                {new Date(update.publishedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
              </p>
              <h3 className="mt-1 break-words text-lg sm:text-[20px] font-bold text-[#383838]">{update.title}</h3>
              {update.imagePath && (
                <img
                  src={`${siteUrl}${update.imagePath}`}
                  alt=""
                  loading="lazy"
                  className="mt-3 max-h-[480px] w-full rounded-xl object-cover"
                />
              )}
              <div
                className="hc-rich-text mt-3 break-words text-[15px] sm:text-[17px] text-[#383838] leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(update.body) }}
              />
            </li>
          ))}
        </ul>
      )}

      {/* Donors */}
      {activeTab === "Donors" && (
        <div>
          {campaign.donors != null && (
            <p className="text-[14px] text-[#737373] mb-4">
              {campaign.donors.toLocaleString()} donor{campaign.donors !== 1 ? "s" : ""} have contributed so far.
            </p>
          )}
          {(campaign.donorItems ?? []).length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {campaign.donorItems.map((donor, i) => (
                <li key={i} className="flex items-center justify-between bg-[#F9F9F9] rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 border border-[#EBEBEB] gap-2">
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="text-[14px] font-semibold text-[#383838] truncate">{donor.name ?? "Anonymous"}</p>
                    <p className="text-[11px] text-[#737373] mt-0.5">
                      {donor.lastDonatedAt ? new Date(donor.lastDonatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}
                    </p>
                  </div>
                  <span className="text-sm sm:text-[15px] font-bold text-[#383838] tabular-nums shrink-0">
                    {donor.currency ?? "$"}&nbsp;{donor.totalAmount?.toLocaleString() ?? "—"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm sm:text-[16px] text-[#737373]">Donor information is not available.</p>
          )}
        </div>
      )}
    </div>
  );
}
export default CampaignTabs;