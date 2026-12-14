"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useDonation } from "@/context/DonationContext";
import { normalizeSuggestedData } from "@/utils/campaignData";
import { getAdminFormGoalsDates, getAdminFormReview, getAdminSettingsExchangeRates, getAdminSettingsGeneral } from "@/services/admin";
import { clearAdminCache } from "@/services/adminCache";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import Step1Gift from "@/app/donate/steps/Step1Gift";
import Step2Details from "@/app/donate/steps/Step2Details";
import Step3Payment from "@/app/donate/steps/Step3Payment";
import { PreviewEditProvider, PreviewUpdateProvider } from "@/app/donate/steps/StepComponents/PreviewRegion";
import { getChangedPreviewRegions, PREVIEW_REGION_TO_BUILDER_SECTION } from "../previewRegions";

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readStoredCampaignData() {
  try {
    return JSON.parse(sessionStorage.getItem("campaignData") || "null");
  } catch {
    return null;
  }
}

const PREVIEW_READY_KEY = "hc_admin_preview_ready";
const PREVIEW_READY_MS = 5 * 60 * 1000;

function readPreviewReady(formId) {
  if (!formId) return false;
  try {
    const raw = sessionStorage.getItem(PREVIEW_READY_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Boolean(parsed && parsed.formId === formId && Date.now() - parsed.at < PREVIEW_READY_MS);
  } catch {
    return false;
  }
}

function markPreviewReady(formId) {
  if (!formId) return;
  try {
    sessionStorage.setItem(PREVIEW_READY_KEY, JSON.stringify({ formId, at: Date.now() }));
  } catch {}
}

function normalizeReviewResponse(res) {
  return res?.data?.data || res?.data || {};
}

function normalizeGoalsDatesResponse(res) {
  return res?.data?.data || res?.data?.item || res?.data?.goalsDates || res?.data || {};
}

function normalizeGeneralSettingsResponse(res) {
  return res?.data?.data || res?.data || {};
}

function normalizeSuggestedNumbers(value) {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const out = [];
  for (const x of list) {
    const n = typeof x === "number" ? x : Number(x?.value ?? x?.amount ?? x);
    if (!Number.isFinite(n) || n <= 0) continue;
    out.push(n);
  }
  const seen = new Set();
  return out.filter((n) => {
    const key = String(n);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildCurrenciesWithRates(goalsDates, exchangeRates, fallbackCurrency = "") {
  const raw = goalsDates?.currency ?? goalsDates?.currencies ?? [];
  const codes = (Array.isArray(raw) ? raw : [raw])
    .map((code) => String(code || "").trim().toUpperCase())
    .filter(Boolean);
  if (!codes.length && fallbackCurrency) {
    const fallbackList = Array.isArray(fallbackCurrency) ? fallbackCurrency : [fallbackCurrency];
    codes.push(...fallbackList.map((code) => String(code || "").trim().toUpperCase()).filter(Boolean));
  }

  const uniqueCodes = [...new Set(codes)];
  const ratesByCurrency = new Map(
    (Array.isArray(exchangeRates) ? exchangeRates : []).map((item) => [
      String(item?.currency || "").trim().toUpperCase(),
      item?.rate ?? null,
    ]),
  );

  return uniqueCodes.map((currency) => ({
    currency,
    rate: currency === "USD" ? (ratesByCurrency.get("USD") || "1") : (ratesByCurrency.get(currency) ?? null),
  }));
}

function buildCampaignDataFromAdminReview(review, formId, globalNote = [], causeDropdown = null) {
  const form = review?.form && typeof review.form === "object" ? review.form : {};
  const basics = form?.basics && typeof form.basics === "object" ? form.basics : {};
  const goalsDates = form?.goalsDates && typeof form.goalsDates === "object" ? form.goalsDates : {};
  const sectionsCompleted = review?.sectionsCompleted || form?.sectionsCompleted || {};

  const suggestedRaw = goalsDates?.suggestedAmounts ?? form?.suggestedAmounts ?? [];
  const suggestedAmounts = normalizeSuggestedNumbers(suggestedRaw);

  const causesRaw = Array.isArray(form?.causes) ? form.causes : [];
  const causes = causesRaw.map((c) => {
    const name = String(c?.name || "").trim();
    const id = String(c?.id || c?._id || c?.slug || "").trim() || name;
    return {
      id,
      name,
      description: String(c?.description || "").trim(),
      iconEmoji: String(c?.iconEmoji || "").trim(),
      zakatEligible: Boolean(c?.zakatEligible),
    };
  });

  const addOnsRaw = Array.isArray(form?.addOns) ? form.addOns : [];
  const addOns = addOnsRaw.map((a) => {
    const name = String(a?.name || a?.addonName || "").trim();
    const id = String(a?.id || a?._id || "").trim() || name;
    return {
      id,
      name,
      iconEmoji: String(a?.iconEmoji || "").trim(),
      shortDescription: String(a?.shortDescription || "").trim(),
      labelUnderAmount: String(a?.labelUnderAmount || "").trim(),
      amountFieldLabel: String(a?.amountFieldLabel || "").trim(),
      amount: a?.amount,
      pricing: a?.pricing && typeof a.pricing === "object" ? a.pricing : undefined,
    };
  });

  const zakatEligible = causes.some((c) => Boolean(c.zakatEligible));

  return {
    id: String(formId || form?.id || form?._id || "").trim() || null,
    name: String(basics?.displayName || basics?.name || "").trim(),
    description: String(basics?.description || "").trim(),
    zakatEligible,
    suggestedAmounts,
    suggestedAmountsData: normalizeSuggestedData(suggestedRaw),
    addOns,
    sectionsCompleted,
    globalNote,
    causeDropdown,
    display: form?.publicDisplay && typeof form.publicDisplay === "object" ? form.publicDisplay : {},
    goalsDates: {
      allowOneTimeDonations: goalsDates?.allowOneTimeDonations === undefined ? true : Boolean(goalsDates.allowOneTimeDonations),
      allowRecurringDonations: goalsDates?.allowRecurringDonations === undefined ? true : Boolean(goalsDates.allowRecurringDonations),
      allowRecurringSplit: goalsDates?.allowRecurringSplit === undefined ? true : Boolean(goalsDates.allowRecurringSplit),
      allowCustomRecurringSchedule: goalsDates?.allowCustomRecurringSchedule === undefined ? true : Boolean(goalsDates.allowCustomRecurringSchedule),
      enableTipping: goalsDates?.enableTipping === undefined ? false : Boolean(goalsDates.enableTipping),
      minimumDonation: goalsDates?.minimumDonation ?? 0,
      maximumDonation: goalsDates?.maximumDonation ?? null,
      customNotes: Array.isArray(goalsDates?.customNotes) ? goalsDates.customNotes : [],
      recurringPresets: Array.isArray(goalsDates?.recurringPresets) ? goalsDates.recurringPresets : [],
      allowAnonymousDonations: goalsDates?.allowAnonymousDonations === undefined ? false : Boolean(goalsDates.allowAnonymousDonations),
      showGlobalNote: goalsDates?.showGlobalNote === undefined ? false : Boolean(goalsDates.showGlobalNote),
      endAt: goalsDates?.endAt ?? form?.endAt ?? null,
    },
    causes,
  };
}

const STEPS = [Step1Gift, Step2Details, Step3Payment];
const CAMPAIGN_BASE = "admin/forms/preview";
const STORAGE_FORM_KEY = "hc_admin_preview_form_id";
const REVIEW_REGIONS = new Set(["causes", "addons", "marketing"]);
const GOALS_REGIONS = new Set(["amount", "recurring", "tipping", "notes", "details", "anonymous", "payment"]);
const EDITABLE_PREVIEW_REGIONS = new Set(Object.keys(PREVIEW_REGION_TO_BUILDER_SECTION));

function PreviewFrame({ children }) {
  return (
    <div className="fixed inset-0 z-[300] overflow-y-auto overscroll-contain bg-white">
      {children}
    </div>
  );
}

const AdminFormPreviewStepPage = () => {
  const { step } = useParams();
  const searchParams = useSearchParams();
  const { data, update, reset } = useDonation();
  const updateRef = useRef(update);
  const resetRef = useRef(reset);
  const dataRef = useRef(data);

  useEffect(() => {
    updateRef.current = update;
    resetRef.current = reset;
    dataRef.current = data;
  }, [update, reset, data]);

  const stepNum = useMemo(() => Number.parseInt(String(step || ""), 10), [step]);
  const index = Number.isFinite(stepNum) ? stepNum - 1 : -1;
  const StepComponent = index >= 0 && index < STEPS.length ? STEPS[index] : null;

  const formIdParam = useMemo(() => String(searchParams.get("formId") || "").trim(), [searchParams]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dataVersion, setDataVersion] = useState(0);
  const [updatingRegions, setUpdatingRegions] = useState(() => new Set());
  const [embedded, setEmbedded] = useState(false);
  const mountedRef = useRef(true);
  const loadSeqRef = useRef(0);
  const cacheRef = useRef(null);
  const refreshTimerRef = useRef(null);
  const pendingHintedRef = useRef(new Set());
  const pendingForceRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    setEmbedded(window.parent !== window);
    return () => {
      mountedRef.current = false;
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  const sendRegionClick = useCallback((region) => {
    if (!region) return;
    window.parent.postMessage({ type: "hc-admin-preview:region-click", region }, window.location.origin);
  }, []);

  const loadPreviewData = useCallback(async ({ silent = false, hintedRegions = [], force = false } = {}) => {
    const seq = ++loadSeqRef.current;
    if (!silent) {
      setError("");
      setLoading(true);
    }

    try {
      const storedFormId = (() => {
        try {
          return String(sessionStorage.getItem(STORAGE_FORM_KEY) || "").trim();
        } catch {
          return "";
        }
      })();

      const resolvedFormId = formIdParam || storedFormId;
      if (!resolvedFormId) {
        if (silent) {
          window.parent.postMessage({ type: "hc-admin-preview:error", message: "Missing formId." }, window.location.origin);
        } else {
          setError("Missing formId.");
          setLoading(false);
        }
        return;
      }

      if (!silent && storedFormId && storedFormId !== resolvedFormId) {
        resetRef.current();
      }

      try {
        sessionStorage.setItem(STORAGE_FORM_KEY, resolvedFormId);
      } catch {}

      if (!silent) updateRef.current({ campaign: CAMPAIGN_BASE, maxStep: 3 });

      const cached = cacheRef.current;
      const isInitial = !cached;
      const wantReview =
        isInitial || force || hintedRegions.some((region) => REVIEW_REGIONS.has(region));
      const wantGoals =
        isInitial || force || hintedRegions.some((region) => GOALS_REGIONS.has(region));
      const wantSettings = isInitial || force;
      const wantRates = isInitial || force;

      if (force) clearAdminCache("settings-");

      const [reviewRes, goalsRes, generalSettingsRes, exchangeRatesRes] = await Promise.all([
        wantReview ? getAdminFormReview(resolvedFormId, { cache: "no-store" }) : Promise.resolve(null),
        wantGoals ? getAdminFormGoalsDates(resolvedFormId, { cache: "no-store" }) : Promise.resolve(null),
        wantSettings ? getAdminSettingsGeneral().catch(() => null) : Promise.resolve(null),
        wantRates ? getAdminSettingsExchangeRates().catch(() => null) : Promise.resolve(null),
      ]);

      if (!mountedRef.current || seq !== loadSeqRef.current) return;

      const generalSettings = generalSettingsRes
        ? normalizeGeneralSettingsResponse(generalSettingsRes)
        : (cached?.generalSettings ?? {});
      const exchangeRates = exchangeRatesRes
        ? (Array.isArray(exchangeRatesRes?.data?.exchangeRates) ? exchangeRatesRes.data.exchangeRates : [])
        : (cached?.exchangeRates ?? []);
      const review = reviewRes ? normalizeReviewResponse(reviewRes) : (cached?.review ?? {});
      const goalsDatesRaw = goalsRes ? normalizeGoalsDatesResponse(goalsRes) : (cached?.goalsDatesRaw ?? {});
      cacheRef.current = { generalSettings, exchangeRates, review, goalsDatesRaw };
      const globalNote = generalSettings?.organization?.globalNote ?? [];
      const causeDropdown = generalSettings?.organization?.causeDropdown ?? null;
      const campaignData = buildCampaignDataFromAdminReview(review, resolvedFormId, globalNote, causeDropdown);

      const currenciesWithRates = buildCurrenciesWithRates(
        goalsDatesRaw,
        exchangeRates,
        review?.form?.currency || campaignData?.goalsDates?.currency || "USD",
      );
      campaignData.currenciesWithRates = currenciesWithRates;
      const primaryCurrency = currenciesWithRates[0]?.currency || "USD";

      const goalsDatesCompleted = Boolean(campaignData?.sectionsCompleted?.goalsDates);
      const overrideSuggested = goalsDatesCompleted ? normalizeSuggestedNumbers(goalsDatesRaw?.suggestedAmounts) : [];
      campaignData.suggestedAmounts = overrideSuggested;
      campaignData.suggestedAmountsData = goalsDatesCompleted ? normalizeSuggestedData(goalsDatesRaw?.suggestedAmounts) : [];
      campaignData.goalsDates = {
        ...(campaignData.goalsDates || {}),
        ...(goalsDatesCompleted
          ? {
              allowOneTimeDonations:
                goalsDatesRaw?.allowOneTimeDonations === undefined ? campaignData.goalsDates?.allowOneTimeDonations : Boolean(goalsDatesRaw.allowOneTimeDonations),
              allowRecurringDonations:
                goalsDatesRaw?.allowRecurringDonations === undefined ? campaignData.goalsDates?.allowRecurringDonations : Boolean(goalsDatesRaw.allowRecurringDonations),
              allowRecurringSplit:
                goalsDatesRaw?.allowRecurringSplit === undefined ? campaignData.goalsDates?.allowRecurringSplit : Boolean(goalsDatesRaw.allowRecurringSplit),
              allowCustomRecurringSchedule:
                goalsDatesRaw?.allowCustomRecurringSchedule === undefined ? campaignData.goalsDates?.allowCustomRecurringSchedule : Boolean(goalsDatesRaw.allowCustomRecurringSchedule),
              enableTipping:
                goalsDatesRaw?.enableTipping === undefined ? campaignData.goalsDates?.enableTipping : Boolean(goalsDatesRaw.enableTipping),
              minimumDonation: goalsDatesRaw?.minimumDonation ?? campaignData.goalsDates?.minimumDonation ?? 0,
              maximumDonation: goalsDatesRaw?.maximumDonation ?? campaignData.goalsDates?.maximumDonation ?? null,
              customNotes: Array.isArray(goalsDatesRaw?.customNotes) ? goalsDatesRaw.customNotes : campaignData.goalsDates?.customNotes || [],
              recurringPresets: Array.isArray(goalsDatesRaw?.recurringPresets) ? goalsDatesRaw.recurringPresets : campaignData.goalsDates?.recurringPresets || [],
              showGlobalNote:
                goalsDatesRaw?.showGlobalNote === undefined ? campaignData.goalsDates?.showGlobalNote : Boolean(goalsDatesRaw.showGlobalNote),
              allowAnonymousDonations:
                goalsDatesRaw?.allowAnonymousDonations === undefined
                  ? campaignData.goalsDates?.allowAnonymousDonations
                  : Boolean(goalsDatesRaw.allowAnonymousDonations),
              paymentMethods: Array.isArray(goalsDatesRaw?.paymentMethods)
                ? goalsDatesRaw.paymentMethods
                : campaignData.goalsDates?.paymentMethods || [],
              endAt: goalsDatesRaw?.endAt ?? campaignData.goalsDates?.endAt ?? null,
            }
          : {}),
      };

      let previewRegions = new Set();
      if (silent) {
        const diffRegions = getChangedPreviewRegions(readStoredCampaignData(), campaignData);
        previewRegions = new Set([...hintedRegions, ...diffRegions]);
        if (previewRegions.size) {
          setUpdatingRegions(previewRegions);
          await wait(450);
          if (!mountedRef.current || seq !== loadSeqRef.current) return;
        }
      }

      try {
        sessionStorage.setItem("campaignData", JSON.stringify(campaignData));
      } catch {}
      markPreviewReady(resolvedFormId);

      if (silent) {
        const offeredCurrencies = currenciesWithRates.map((item) => item.currency);
        const currentCurrency = String(dataRef.current?.currency || "").trim().toUpperCase();
        const nextCurrency = offeredCurrencies.includes(currentCurrency) ? currentCurrency : primaryCurrency;
        updateRef.current({ campaign: CAMPAIGN_BASE, maxStep: 3, currency: nextCurrency });
        setDataVersion((version) => version + 1);
      } else {
        updateRef.current({ currency: primaryCurrency });
      }

      setError("");
      setLoading(false);

      if (silent) {
        if (previewRegions.size) {
          await wait(300);
          if (!mountedRef.current || seq !== loadSeqRef.current) return;
        }
        setUpdatingRegions(new Set());
      }

      if (silent) {
        window.parent.postMessage({ type: "hc-admin-preview:updated" }, window.location.origin);
      }
    } catch (e) {
      if (!mountedRef.current || seq !== loadSeqRef.current) return;
      if (silent) {
        setUpdatingRegions(new Set());
        window.parent.postMessage(
          { type: "hc-admin-preview:error", message: e?.message || "Failed to refresh preview." },
          window.location.origin,
        );
      } else {
        setError(e?.message || "Failed to load preview.");
        setLoading(false);
      }
    }
  }, [formIdParam]);

  useEffect(() => {
    const storedFormId = (() => {
      try {
        return String(sessionStorage.getItem(STORAGE_FORM_KEY) || "").trim();
      } catch {
        return "";
      }
    })();
    const resolvedFormId = formIdParam || storedFormId;
    const cachedData = readStoredCampaignData();

    if (resolvedFormId && cachedData && readPreviewReady(resolvedFormId)) {
      const primaryCurrency = cachedData?.currenciesWithRates?.[0]?.currency;
      updateRef.current({
        campaign: CAMPAIGN_BASE,
        maxStep: 3,
        ...(primaryCurrency ? { currency: primaryCurrency } : {}),
      });
      markPreviewReady(resolvedFormId);
      setLoading(false);
      return;
    }

    void loadPreviewData();
  }, [loadPreviewData, formIdParam]);

  useEffect(() => {
    function onPreviewRefresh(event) {
      if (event.origin !== window.location.origin) return;
      if (event.source !== window.parent) return;
      if (event.data?.type !== "hc-admin-preview:refresh") return;

      const hinted = Array.isArray(event.data?.regions) ? event.data.regions.filter(Boolean) : [];
      const force = event.data?.force === true;
      if (hinted.length) {
        for (const region of hinted) pendingHintedRef.current.add(region);
        setUpdatingRegions((prev) => {
          const next = new Set(prev);
          for (const region of hinted) next.add(region);
          return next;
        });
      }
      if (force) pendingForceRef.current = true;

      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = window.setTimeout(() => {
        const hintedRegions = Array.from(pendingHintedRef.current);
        const forceNow = pendingForceRef.current;
        pendingHintedRef.current = new Set();
        pendingForceRef.current = false;
        if (!mountedRef.current) return;
        if (hintedRegions.length || forceNow) {
          void loadPreviewData({ silent: true, hintedRegions, force: forceNow });
        } else {
          setUpdatingRegions(new Set());
        }
      }, 250);
    }

    window.addEventListener("message", onPreviewRefresh);
    window.parent.postMessage({ type: "hc-admin-preview:ready" }, window.location.origin);
    return () => {
      window.removeEventListener("message", onPreviewRefresh);
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, [loadPreviewData]);

  if (!StepComponent) {
    return (
      <PreviewFrame>
        <div className="p-4 text-sm text-muted-foreground">
          Invalid step.
        </div>
      </PreviewFrame>
    );
  }

  if (loading) {
    return (
      <PreviewFrame>
        <div className="p-4"><Skeleton className="h-6 w-40" /></div>
      </PreviewFrame>
    );
  }

  if (error) {
    return (
      <PreviewFrame>
        <div className="p-4">
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </PreviewFrame>
    );
  }

  return (
    <PreviewFrame>
      <PreviewUpdateProvider updating={updatingRegions}>
        <PreviewEditProvider
          onEdit={embedded ? sendRegionClick : null}
          editableIds={EDITABLE_PREVIEW_REGIONS}
        >
          {index === 0 ? (
            <StepComponent key={dataVersion} campaignSlug={CAMPAIGN_BASE} />
          ) : (
            <StepComponent key={dataVersion} />
          )}
        </PreviewEditProvider>
      </PreviewUpdateProvider>
    </PreviewFrame>
  );
}
export default AdminFormPreviewStepPage;
