"use client";

import { useEffect, useState } from "react";
import { getAdminCampaigns, getAdminForms } from "@/services/admin";

const EMPTY = { campaignOptions: [], formOptions: [] };

const itemsOf = (res) => {
  const items = res?.data?.items || res?.items || [];
  return Array.isArray(items) ? items : [];
};

// The campaign and form lists for a filter. Each form keeps its campaign id, so a form list can
// follow the chosen campaign.
export function useCampaignFormOptions() {
  const [options, setOptions] = useState(EMPTY);
  const [optionsLoading, setOptionsLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    Promise.all([
      getAdminCampaigns({ page: "1", limit: "200", order: "desc", options: true }),
      getAdminForms({ page: "1", limit: "500", order: "desc", options: true }),
    ])
      .then(([campaignsRes, formsRes]) => {
        if (!alive) return;
        setOptions({
          campaignOptions: itemsOf(campaignsRes)
            .map((c) => ({ value: String(c?.id || c?._id || ""), label: String(c?.name || c?.slug || "—") }))
            .filter((o) => o.value),
          formOptions: itemsOf(formsRes)
            .map((f) => ({
              value: String(f?.id || f?._id || ""),
              label: String(f?.name || f?.title || "—"),
              campaignId: String(f?.campaignId || f?.campaign?._id || f?.campaign || ""),
            }))
            .filter((o) => o.value),
        });
      })
      .catch(() => {
        if (alive) setOptions(EMPTY);
      })
      .finally(() => {
        if (alive) setOptionsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  return { ...options, optionsLoading };
}
