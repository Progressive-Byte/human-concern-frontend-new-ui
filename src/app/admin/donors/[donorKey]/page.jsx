"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import {
  getAdminDonorBreakdown,
  getAdminDonorByKey,
  updateAdminDonorStatus,
} from "@/services/admin";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import SendDonorEmailModal from "../components/SendDonorEmailModal";
import DonorDetailHeader from "../components/DonorDetailHeader";
import DonorGivingSummaryCard from "../components/DonorGivingSummaryCard";
import DonorActionsPanel from "../components/DonorActionsPanel";
import DonorProfileCard from "../components/DonorProfileCard";
import DonorFundBreakdownCard from "../components/DonorFundBreakdownCard";
import EditDonorProfileModal from "../components/EditDonorProfileModal";
import DonorRecurringPaymentsPanel from "../components/DonorRecurringPaymentsPanel";
import DonorPaymentHistoryPanel from "../components/DonorPaymentHistoryPanel";
import DonorActivityPanel from "../components/DonorActivityPanel";

const TAB_VALUES = ["overview", "recurring", "payments", "activity"];
const TAB_PANEL_PARAMS = {
  recurring: ["recurringStatus", "recurringPage", "recurringLimit"],
  payments: ["paymentStatus", "paymentPage", "paymentLimit"],
  activity: ["activityPage", "activityLimit"],
};

function decodeDonorKey(param) {
  const v = Array.isArray(param) ? param[0] : param;
  const s = String(v || "");
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function unwrapObject(res) {
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  return res || null;
}

function SectionError({ message, onRetry }) {
  return (
    <Alert variant="destructive">
      <AlertIcon size={16} />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}

const AdminDonorDetailPage = () => {
  const toast = useToast();
  const router = useRouter();
  const params = useParams();
  const donorKey = useMemo(() => decodeDonorKey(params?.donorKey), [params]);

  function goBackToDonors() {
    let fallback = "/admin/donors";
    if (typeof window !== "undefined") {
      const current = new URLSearchParams(window.location.search);
      const sp = new URLSearchParams();
      [
        "q",
        "status",
        "type",
        "campaignId",
        "formId",
        "recurring",
        "minTotal",
        "maxTotal",
        "lastDonation",
        "sort",
        "order",
        "page",
        "limit",
      ].forEach((key) => {
        const value = current.get(key);
        if (value) sp.set(key, value);
      });
      const qs = sp.toString();
      fallback = `/admin/donors${qs ? `?${qs}` : ""}`;
    }
    router.push(fallback);
  }

  const [donorLoading, setDonorLoading] = useState(true);
  const [donorError, setDonorError] = useState("");
  const [donor, setDonor] = useState(null);
  const [stats, setStats] = useState(null);

  const [breakdown, setBreakdown] = useState(null);
  const [sectionLoading, setSectionLoading] = useState({ breakdown: true });
  const [sectionErrors, setSectionErrors] = useState({});

  const [retryToken, setRetryToken] = useState({
    core: 0,
    breakdown: 0,
  });

  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [confirmStatusLoading, setConfirmStatusLoading] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState("overview");
  const [visitedTabs, setVisitedTabs] = useState({ overview: true });
  const tabBarWrapRef = useRef(null);

  const scrollToTabs = useCallback(() => {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      tabBarWrapRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncFromUrl = (shouldScroll = false) => {
      const raw = new URLSearchParams(window.location.search).get("tab");
      const next = TAB_VALUES.includes(raw) ? raw : "overview";
      setTab(next);
      setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
      if (shouldScroll) scrollToTabs();
    };
    syncFromUrl(false);
    const handlePopState = () => syncFromUrl(true);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [scrollToTabs]);

  const changeTab = useCallback((next) => {
    if (!TAB_VALUES.includes(next) || next === tab) return;
    setTab(next);
    setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const [panelName, keys] of Object.entries(TAB_PANEL_PARAMS)) {
      if (panelName !== next) keys.forEach((key) => sp.delete(key));
    }
    if (next === "overview") sp.delete("tab");
    else sp.set("tab", next);
    const qs = sp.toString();
    window.history.pushState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    scrollToTabs();
  }, [tab, scrollToTabs]);

  const updateUrlParams = useCallback((patch) => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch || {})) {
      if (value === null || value === undefined || value === "") sp.delete(key);
      else sp.set(key, String(value));
    }
    const qs = sp.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, []);

  function retrySection(name) {
    setRetryToken((prev) => ({ ...prev, [name]: (prev[name] || 0) + 1 }));
  }

  useEffect(() => {
    let alive = true;
    if (!donorKey) return;

    async function loadDonor() {
      setDonorLoading(true);
      setDonorError("");
      try {
        const donorRes = await getAdminDonorByKey(donorKey);
        if (!alive) return;
        const donorPayload = unwrapObject(donorRes);
        const donorObj = donorPayload?.donor && typeof donorPayload.donor === "object" ? donorPayload.donor : donorPayload;
        const statsObj = donorPayload?.stats && typeof donorPayload.stats === "object" ? donorPayload.stats : null;
        const normalizedDonor = donorObj
          ? {
              ...donorObj,
              key: String(donorObj?.key || donorObj?.donorKey || donorPayload?.donorKey || donorObj?.id || ""),
              type: String(donorObj?.type || donorObj?.donorType || ""),
              donorType: String(donorObj?.donorType || donorObj?.type || ""),
            }
          : null;
        setDonor(normalizedDonor);
        setStats(statsObj);
      } catch (e) {
        if (!alive) return;
        setDonorError(e?.message || "Failed to load donor details.");
      } finally {
        if (alive) setDonorLoading(false);
      }
    }

    loadDonor();
    return () => {
      alive = false;
    };
  }, [donorKey, retryToken.core]);

  useEffect(() => {
    let alive = true;
    if (!donorKey) return;

    async function loadBreakdown() {
      setSectionLoading((prev) => ({ ...prev, breakdown: true }));
      setSectionErrors((prev) => ({ ...prev, breakdown: "" }));
      try {
        const res = await getAdminDonorBreakdown(donorKey);
        if (!alive) return;
        const payload = unwrapObject(res);
        setBreakdown(
          payload && typeof payload === "object"
            ? {
                summary: payload.summary || null,
                funds: Array.isArray(payload.funds) ? payload.funds : [],
                campaigns: Array.isArray(payload.campaigns) ? payload.campaigns : [],
                forms: Array.isArray(payload.forms) ? payload.forms : [],
              }
            : { summary: null, funds: [], campaigns: [], forms: [] },
        );
      } catch (e) {
        if (!alive) return;
        setSectionErrors((prev) => ({ ...prev, breakdown: e?.message || "Failed to load breakdown." }));
        setBreakdown(null);
      } finally {
        if (alive) setSectionLoading((prev) => ({ ...prev, breakdown: false }));
      }
    }

    loadBreakdown();
    return () => {
      alive = false;
    };
  }, [donorKey, retryToken.breakdown]);

  async function confirmToggleStatus() {
    if (!donorKey) return;
    if (String(donor?.donorType || donor?.type || "").toLowerCase() !== "user") {
      toast.info("Status change applies to registered users only.");
      setConfirmStatusOpen(false);
      return;
    }
    const current = String(donor?.status || "").toLowerCase();
    const nextStatus = current === "active" ? "inactive" : "active";

    setConfirmStatusLoading(true);
    try {
      await updateAdminDonorStatus(donorKey, { status: nextStatus });
      toast.success(nextStatus === "active" ? "Donor activated" : "Donor suspended");
      setDonor((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    } catch (e) {
      toast.error(e?.message || "Status update failed");
    } finally {
      setConfirmStatusLoading(false);
      setConfirmStatusOpen(false);
    }
  }

  const lifetime = Number(stats?.lifetimeAmountUsd ?? stats?.totalDonated ?? donor?.totalDonated ?? 0);
  const paidCount = Number(stats?.paidReceiptCount ?? stats?.donationCount ?? donor?.donationCount ?? 0);
  const scheduleCount =
    Number(stats?.activeSchedules || 0) +
    Number(stats?.pausedSchedules || 0) +
    Number(stats?.cancelledSchedules || 0) +
    Number(stats?.completedSchedules || 0);
  const hasGivingHistory =
    lifetime > 0 ||
    paidCount > 0 ||
    scheduleCount > 0 ||
    (Array.isArray(breakdown?.funds) && breakdown.funds.length > 0);
  const givingLoading = donorLoading || (sectionLoading.breakdown && !breakdown);
  const activityCount = Number(stats?.activityCount || 0);
  const tabItems = [
    { value: "overview", label: "Overview" },
    {
      value: "recurring",
      label: "Recurring Payments",
      badge: scheduleCount > 0 ? scheduleCount : undefined,
    },
    {
      value: "payments",
      label: "Payment History",
      badge: paidCount > 0 ? paidCount : undefined,
    },
    {
      value: "activity",
      label: "Activity",
      badge: activityCount > 0 ? activityCount : undefined,
    },
  ];
  return (
    <main className="min-h-full min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
      {donorError ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{donorError}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => retrySection("core")}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {donorError && !donor ? null : (
        <>
      <DonorDetailHeader
        donor={donor}
        stats={stats}
        loading={donorLoading}
        onSendEmail={() => setEmailOpen(true)}
        onBack={goBackToDonors}
      />

      <div ref={tabBarWrapRef}>
        <AdminTabBar
          items={tabItems}
          value={tab}
          onChange={changeTab}
          ariaLabel="Donor sections"
          idPrefix="donor-detail"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={`space-y-5 ${tab === "overview" ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <div
            id="donor-detail-panel-overview"
            role="tabpanel"
            aria-labelledby="donor-detail-tab-overview"
            tabIndex={0}
            className={tab === "overview" ? "space-y-5" : "hidden"}
          >
            {givingLoading || hasGivingHistory ? (
              sectionErrors.breakdown ? (
                <SectionError message={sectionErrors.breakdown} onRetry={() => retrySection("breakdown")} />
              ) : (
                <DonorFundBreakdownCard
                  breakdown={breakdown}
                  loading={donorLoading || (sectionLoading.breakdown && !breakdown)}
                />
              )
            ) : (
              <Card className="ring-0">
                <Empty className="border-0 py-10">
                  <EmptyDescription>No giving history yet.</EmptyDescription>
                </Empty>
              </Card>
            )}
          </div>

          {visitedTabs.recurring ? (
            <div
              id="donor-detail-panel-recurring"
              role="tabpanel"
              aria-labelledby="donor-detail-tab-recurring"
              tabIndex={0}
              className={tab === "recurring" ? "" : "hidden"}
            >
              <DonorRecurringPaymentsPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}

          {visitedTabs.payments ? (
            <div
              id="donor-detail-panel-payments"
              role="tabpanel"
              aria-labelledby="donor-detail-tab-payments"
              tabIndex={0}
              className={tab === "payments" ? "" : "hidden"}
            >
              <DonorPaymentHistoryPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}

          {visitedTabs.activity ? (
            <div
              id="donor-detail-panel-activity"
              role="tabpanel"
              aria-labelledby="donor-detail-tab-activity"
              tabIndex={0}
              className={tab === "activity" ? "" : "hidden"}
            >
              <DonorActivityPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}
        </div>

        {tab === "overview" ? (
          <div className="space-y-5">
            <DonorGivingSummaryCard donor={donor} stats={stats} loading={donorLoading} />
            <DonorProfileCard donor={donor} loading={donorLoading} onEdit={() => setEditOpen(true)} />
            <DonorActionsPanel
              donor={donor}
              loading={donorLoading}
              onToggleStatus={() => setConfirmStatusOpen(true)}
            />
          </div>
        ) : null}
      </div>
        </>
      )}

      <ConfirmDialog
        open={confirmStatusOpen}
        title={String(donor?.status || "").toLowerCase() === "active" ? "Suspend donor?" : "Activate donor?"}
        description={
          donor
            ? `${String(donor?.status || "").toLowerCase() === "active" ? "Suspend" : "Activate"} ${String(donor?.name || donor?.email || "this donor")}?`
            : "Change donor status?"
        }
        confirmText={String(donor?.status || "").toLowerCase() === "active" ? "Suspend" : "Activate"}
        loading={confirmStatusLoading}
        onConfirm={confirmToggleStatus}
        onClose={() => {
          if (confirmStatusLoading) return;
          setConfirmStatusOpen(false);
        }}
      />

      <SendDonorEmailModal open={emailOpen} donor={donor} onClose={() => setEmailOpen(false)} onSent={() => setEmailOpen(false)} />

      <EditDonorProfileModal
        open={editOpen}
        donorKey={donorKey}
        donor={donor}
        onClose={() => setEditOpen(false)}
        onSaved={(fresh) => {
          if (fresh) {
            setDonor((prev) => ({
              ...prev,
              ...fresh,
              key: String(fresh.key || fresh.donorKey || fresh.id || prev?.key || ""),
              type: String(fresh.type || fresh.donorType || prev?.type || ""),
              donorType: String(fresh.donorType || fresh.type || prev?.donorType || ""),
            }));
          }
          setEditOpen(false);
          retrySection("core");
        }}
      />

    </main>
  );
};

export default AdminDonorDetailPage;
