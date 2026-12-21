"use client";

import { useEffect, useMemo } from "react";
import { useDonation } from "@/context/DonationContext";

const MODES = ["checked", "unchecked", "hidden"];
const DEFAULT_MODE = "checked";
const DEFAULT_CONSENT_TEXT = "Yes, send me updates about this campaign and future appeals.";

// The admin sets this in Public Display; the value travels with campaignData.
function readMarketingConfig() {
  try {
    const meta = JSON.parse(sessionStorage.getItem("campaignData") || "{}");
    const display = meta?.display && typeof meta.display === "object" ? meta.display : {};
    const mode = String(display.marketingConsentMode || "").trim().toLowerCase();
    const text = String(display.marketingConsentText || "").trim();
    return {
      mode: MODES.includes(mode) ? mode : DEFAULT_MODE,
      text: text || DEFAULT_CONSENT_TEXT,
    };
  } catch {
    return { mode: DEFAULT_MODE, text: DEFAULT_CONSENT_TEXT };
  }
}

const MarketingConsent = () => {
  const { data, update } = useDonation();
  const config = useMemo(() => readMarketingConfig(), []);
  const mode = config.mode;
  const hidden = mode === "hidden";
  const touched = data.marketingConsentTouched === true;

  // Apply the form's default once, unless the donor already made a choice on this form.
  useEffect(() => {
    if (touched) return;
    const next = mode === "unchecked" || hidden ? false : true;
    if (data.marketingConsent !== next) update({ marketingConsent: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (hidden) return null;

  return (
    <label className="flex items-start gap-2.5 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={data.marketingConsent !== false}
        onChange={(e) => update({ marketingConsent: e.target.checked, marketingConsentTouched: true })}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CCCCCC] accent-[#EA3335] focus:ring-[#EA3335]"
      />
      <span className="text-[12px] text-[#737373] leading-snug">
        {config.text}
      </span>
    </label>
  );
};

export default MarketingConsent;
