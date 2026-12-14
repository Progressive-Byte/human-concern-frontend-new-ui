const pending = new Set();

/** Called when an admin step persists a change, so the preview knows which block to cover. */
export function reportPreviewRegions(regions) {
  if (!Array.isArray(regions)) return;
  for (const region of regions) {
    if (region) pending.add(region);
  }
}

/** Takes (and clears) the regions reported since the last preview refresh. */
export function takePreviewRegions() {
  const regions = Array.from(pending);
  pending.clear();
  return regions;
}
