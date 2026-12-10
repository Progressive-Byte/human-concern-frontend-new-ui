"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getPublicBranding, getPublicIntegrations } from "@/services/campaignService";

const DEFAULT_PRIMARY = "#EA3335";
const DEFAULT_ACCENT = "#055A46";

const BrandingContext = createContext({
  primaryColor: DEFAULT_PRIMARY,
  accentColor: DEFAULT_ACCENT,
  donationPrimaryColor: "",
  progressBarColor: "",
  resolvedProgressBarColor: DEFAULT_PRIMARY,
  showProgressBar: true,
  showStepIndicator: true,
  donationThemeStyle: {},
  googleMapsApiKey: null,
});

function normalizeHex(value, fallback) {
  const input = String(value || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(input)) return input.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(input)) {
    const short = input.slice(1);
    return `#${short.split("").map((ch) => ch + ch).join("")}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(input)) return `#${input}`.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(input)) {
    return `#${input.split("").map((ch) => ch + ch).join("")}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const value = hex.slice(1);
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function mixColors(baseHex, mixHex, weight) {
  const base = hexToRgb(baseHex);
  const mix = hexToRgb(mixHex);
  const ratio = Math.max(0, Math.min(1, Number(weight) || 0));
  return rgbToHex({
    r: base.r + (mix.r - base.r) * ratio,
    g: base.g + (mix.g - base.g) * ratio,
    b: base.b + (mix.b - base.b) * ratio,
  });
}

function buildPrimaryStyle(color) {
  const primary = normalizeHex(color, DEFAULT_PRIMARY);
  const primaryRgb = hexToRgb(primary);

  return {
    "--brand-primary": primary,
    "--brand-primary-rgb": `${primaryRgb.r} ${primaryRgb.g} ${primaryRgb.b}`,
    "--brand-primary-50": mixColors(primary, "#FFFFFF", 0.94),
    "--brand-primary-100": mixColors(primary, "#FFFFFF", 0.88),
    "--brand-primary-700": mixColors(primary, "#000000", 0.16),
  };
}

function buildThemeStyle(primaryColor, accentColor) {
  const accent = normalizeHex(accentColor, DEFAULT_ACCENT);
  const accentRgb = hexToRgb(accent);

  return {
    ...buildPrimaryStyle(primaryColor),
    "--brand-accent": accent,
    "--brand-accent-rgb": `${accentRgb.r} ${accentRgb.g} ${accentRgb.b}`,
    "--brand-accent-50": mixColors(accent, "#FFFFFF", 0.94),
    "--brand-accent-100": mixColors(accent, "#FFFFFF", 0.86),
    "--brand-accent-200": mixColors(accent, "#FFFFFF", 0.75),
  };
}

export function BrandingProvider({ children }) {
  const [brandingState, setBrandingState] = useState({
    primaryColor: DEFAULT_PRIMARY,
    accentColor: DEFAULT_ACCENT,
    donationPrimaryColor: "",
    progressBarColor: "",
    // true until Settings says otherwise, so the bar a site already has never disappears silently.
    showProgressBar: true,
    showStepIndicator: true,
    logoPath: "",
    // null = still loading, '' = loaded but not configured, string = the key.
    googleMapsApiKey: null,
  });

  useEffect(() => {
    let alive = true;

    (async () => {
      // Branding and the public integration keys are independent, so fetch them together.
      // Each has its own catch: a failed integrations call must not blank out the branding.
      const [brandingRes, integrationsRes] = await Promise.all([
        getPublicBranding().catch(() => null),
        getPublicIntegrations().catch(() => null),
      ]);
      if (!alive) return;

      const body = brandingRes?.data && typeof brandingRes.data === "object" ? brandingRes.data : brandingRes;
      const branding = body?.branding && typeof body.branding === "object" ? body.branding : body;

      const intBody = integrationsRes?.data && typeof integrationsRes.data === "object" ? integrationsRes.data : integrationsRes;
      const integrations = intBody?.integrations && typeof intBody.integrations === "object" ? intBody.integrations : intBody;

      setBrandingState({
        primaryColor: normalizeHex(branding?.primaryColor, DEFAULT_PRIMARY),
        accentColor: normalizeHex(branding?.accentColor, DEFAULT_ACCENT),
        donationPrimaryColor: normalizeHex(branding?.donationPrimaryColor, ""),
        progressBarColor: normalizeHex(branding?.progressBarColor, ""),
        showProgressBar: branding?.showProgressBar !== false,
        showStepIndicator: branding?.showStepIndicator !== false,
        logoPath: branding?.logo?.path ? String(branding.logo.path) : "",
        googleMapsApiKey: String(integrations?.googleMapsApiKey || ""),
      });
    })();

    return () => {
      alive = false;
    };
  }, []);

  const themeStyle = useMemo(
    () => buildThemeStyle(brandingState.primaryColor, brandingState.accentColor),
    [brandingState.primaryColor, brandingState.accentColor]
  );
  const donationThemeStyle = useMemo(
    () => buildPrimaryStyle(brandingState.donationPrimaryColor || brandingState.primaryColor),
    [brandingState.donationPrimaryColor, brandingState.primaryColor]
  );

  /*
    The donation form's header bar fill. Falls back to the donation colour, then the primary one,
    so a site that never sets it still gets a sensible bar.
  */
  const resolvedProgressBarColor = useMemo(
    () => normalizeHex(
      brandingState.progressBarColor || brandingState.donationPrimaryColor || brandingState.primaryColor,
      DEFAULT_PRIMARY
    ),
    [brandingState.progressBarColor, brandingState.donationPrimaryColor, brandingState.primaryColor]
  );

  const value = useMemo(
    () => ({ ...brandingState, resolvedProgressBarColor, donationThemeStyle }),
    [brandingState, resolvedProgressBarColor, donationThemeStyle]
  );

  return (
    <BrandingContext.Provider value={value}>
      <div className="hc-brand-theme" style={themeStyle}>
        {children}
      </div>
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  return useContext(BrandingContext);
}
