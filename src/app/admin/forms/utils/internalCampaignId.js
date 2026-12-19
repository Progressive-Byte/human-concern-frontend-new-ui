function buildGeneratedInternalCampaignId() {
  const suffix = Math.floor(100 + Math.random() * 900);
  return `1-${suffix}`;
}

export function getOrCreateInternalCampaignId(campaignId) {
  const id = String(campaignId || "").trim();
  const key = `hc_admin_form_internal_campaign_id:${id}`;

  try {
    const existing = String(sessionStorage.getItem(key) || "").trim();
    if (existing) return existing;

    const next = buildGeneratedInternalCampaignId();
    sessionStorage.setItem(key, next);
    return next;
  } catch {
    return buildGeneratedInternalCampaignId();
  }
}
