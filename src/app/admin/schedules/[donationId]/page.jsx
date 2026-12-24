"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { goBackOr } from "@/utils/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { cancelAdminSchedule, getAdminScheduleByDonationId, retryAdminScheduleInstallment } from "@/services/admin";
import ScheduleDetailHeader from "./components/ScheduleDetailHeader";
import ScheduleDonorCard from "./components/ScheduleDonorCard";
import ScheduleDetailsCard from "./components/ScheduleDetailsCard";
import ScheduleStatsCard from "./components/ScheduleStatsCard";
import ScheduleAllocatedCausesCard from "./components/ScheduleAllocatedCausesCard";
import ScheduleRecentActivityCard from "./components/ScheduleRecentActivityCard";
import SchedulePaymentHistoryTable from "./components/SchedulePaymentHistoryTable";
import ScheduleAdminActionsCard from "./components/ScheduleAdminActionsCard";
import SendDonorEmailModal from "@/app/admin/donors/components/SendDonorEmailModal";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";

function decodeParam(param) {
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
  if (res?.data?.data && typeof res.data.data === "object" && !Array.isArray(res.data.data)) return res.data.data;
  return res && typeof res === "object" ? res : null;
}

function useHasPermission(perm) {
  try {
    const ctx = useAdminAuth();
    const admin = ctx?.admin;
    if (!admin) return true;
    const role = String(admin?.role || "").toLowerCase();
    if (role === "super_admin" || role === "super-admin" || role === "admin" || role === "owner") return true;
    const perms = Array.isArray(admin?.permissions) ? admin.permissions : [];
    if (perms.length === 0) return true;
    const required = String(perm || "").toLowerCase();
    const prefix = required.split(".")[0];
    return perms.some((x) => {
      const p = String(x || "").toLowerCase();
      return p === required || p === `${prefix}.*` || p === "*";
    });
  } catch {
    return true;
  }
}

const TAB_VALUES = ["overview", "activity", "payments"];

const AdminScheduleDetailPage = () => {
  const toast = useToast();
  const router = useRouter();
  const params = useParams();

  const donationId = useMemo(() => decodeParam(params?.donationId), [params]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [retryingId, setRetryingId] = useState("");
  const [tab, setTab] = useState("overview");
  const [activityPage, setActivityPage] = useState(1);
  const [activityLimit, setActivityLimit] = useState(20);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLimit, setHistoryLimit] = useState(20);
  const [historyStatus, setHistoryStatus] = useState("");
  const tabBarWrapRef = useRef(null);
  const canRetrySchedule = useHasPermission("schedules.write");

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncFromUrl = () => {
      const raw = new URLSearchParams(window.location.search).get("tab");
      setTab(TAB_VALUES.includes(raw) ? raw : "overview");
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  function changeTab(next) {
    if (!TAB_VALUES.includes(next) || next === tab) return;
    setTab(next);
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (next === "overview") sp.delete("tab");
      else sp.set("tab", next);
      const qs = sp.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    }
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        tabBarWrapRef.current?.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
        });
      });
    }
  }

  function refresh() {
    setRefreshKey((v) => v + 1);
  }

  useEffect(() => {
    let alive = true;
    if (!donationId) return;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await getAdminScheduleByDonationId(donationId, {
          activityPage,
          activityLimit,
          historyPage,
          historyLimit,
          historyStatus,
        });
        if (!alive) return;
        setPayload(unwrapObject(res));
      } catch (e) {
        if (!alive) return;
        setError(e?.message || "Failed to load recurring payment details.");
        setPayload(null);
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [donationId, refreshKey, activityPage, activityLimit, historyPage, historyLimit, historyStatus]);

  const schedule = payload?.schedule && typeof payload.schedule === "object" ? payload.schedule : payload?.data?.schedule || payload?.schedule || null;
  const allocatedCauses = payload?.allocatedCauses || null;
  const stats = payload?.stats || null;
  const recentActivity = Array.isArray(payload?.recentActivity) ? payload.recentActivity : [];
  const activityPagination = payload?.activityPagination || null;
  const paymentHistory = payload?.paymentHistory || null;
  const historyPagination = paymentHistory?.pagination || null;
  const activityTotal = Number(activityPagination?.total ?? recentActivity.length);
  const historyTotal = Number(
    historyPagination?.total ??
      (Array.isArray(paymentHistory?.items) ? paymentHistory.items.length : 0)
  );
  const initialLoading = loading && !payload;
  const tabItems = [
    { value: "overview", label: "Overview" },
    {
      value: "activity",
      label: "Transaction Activity",
      badge: activityTotal > 0 ? activityTotal : undefined,
    },
    {
      value: "payments",
      label: "Payment History",
      badge: historyTotal > 0 ? historyTotal : undefined,
    },
  ];

  function changeHistoryStatus(next) {
    setHistoryStatus(next || "");
    setHistoryPage(1);
  }

  async function handleCancel() {
    if (!donationId) return;
    setCancelLoading(true);
    try {
      await cancelAdminSchedule(donationId);
      toast.success("Recurring payment cancelled");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Cancel failed");
    } finally {
      setCancelLoading(false);
      setCancelConfirmOpen(false);
    }
  }

  async function handleRetry(row) {
    const installmentId = row?.transactionId;
    if (!donationId || !installmentId) return;
    setRetryingId(String(installmentId));
    try {
      await retryAdminScheduleInstallment({ donationId, installmentId });
      toast.success("Retry queued");
      refresh();
    } catch (e) {
      toast.error(e?.message || "Retry failed");
    } finally {
      setRetryingId("");
    }
  }

  return (
    <main className="min-w-0 space-y-5 bg-muted/40 p-4 md:p-6">
      {error ? (
        <Alert variant="destructive">
          <AlertIcon size={16} />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <ScheduleDetailHeader
        schedule={schedule}
        loading={initialLoading}
        onBack={() => goBackOr(router, "/admin/schedules")}
      />

      <div ref={tabBarWrapRef}>
        <AdminTabBar
          items={tabItems}
          value={tab}
          onChange={changeTab}
          ariaLabel="Recurring payment sections"
          idPrefix="schedule-detail"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={`space-y-5 ${tab === "overview" ? "lg:col-span-2" : "lg:col-span-3"}`}>
          <div
            id="schedule-detail-panel-overview"
            role="tabpanel"
            aria-labelledby="schedule-detail-tab-overview"
            tabIndex={0}
            className={tab === "overview" ? "space-y-5" : "hidden"}
          >
            <ScheduleDonorCard schedule={schedule} loading={initialLoading} />
            <ScheduleDetailsCard schedule={schedule} stats={stats} loading={initialLoading} />
            <ScheduleAllocatedCausesCard
              allocatedCauses={allocatedCauses}
              loading={initialLoading}
              currency={String(schedule?.currency || "USD")}
            />
          </div>

          <div
            id="schedule-detail-panel-activity"
            role="tabpanel"
            aria-labelledby="schedule-detail-tab-activity"
            tabIndex={0}
            className={tab === "activity" ? "" : "hidden"}
          >
            <ScheduleRecentActivityCard
              items={recentActivity}
              loading={loading}
              pagination={activityPagination}
              onPageChange={setActivityPage}
              onPageSizeChange={(next) => {
                setActivityLimit(Number(next || 20));
                setActivityPage(1);
              }}
            />
          </div>

          <div
            id="schedule-detail-panel-payments"
            role="tabpanel"
            aria-labelledby="schedule-detail-tab-payments"
            tabIndex={0}
            className={tab === "payments" ? "" : "hidden"}
          >
            <SchedulePaymentHistoryTable
              paymentHistory={paymentHistory}
              loading={loading}
              canRetry={canRetrySchedule}
              retryingId={retryingId}
              onRetry={handleRetry}
              openEnded={schedule?.openEnded === true}
              pagination={historyPagination}
              status={historyStatus}
              onStatusChange={changeHistoryStatus}
              onPageChange={setHistoryPage}
              onPageSizeChange={(next) => {
                setHistoryLimit(Number(next || 20));
                setHistoryPage(1);
              }}
            />
          </div>
        </div>

        {tab === "overview" ? (
          <div className="space-y-5">
            <ScheduleStatsCard stats={stats} loading={initialLoading} currency={String(schedule?.currency || "USD")} />
            <ScheduleAdminActionsCard
              schedule={schedule}
              loading={initialLoading}
              onCancel={() => setCancelConfirmOpen(true)}
              cancelLoading={cancelLoading}
              onEmailDonor={() => setEmailOpen(true)}
            />
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={cancelConfirmOpen}
        title="Cancel this recurring payment?"
        description="Future payments will stop. This cannot be undone."
        confirmText="Cancel recurring"
        loading={cancelLoading}
        onClose={() => setCancelConfirmOpen(false)}
        onConfirm={handleCancel}
      />

      <SendDonorEmailModal
        open={emailOpen}
        donor={{
          key: String(schedule?.donorDisplay?.key || ""),
          name: String(schedule?.donorDisplay?.name || schedule?.donorDisplay?.label || ""),
          email: String(schedule?.donorDisplay?.email || ""),
        }}
        onClose={() => setEmailOpen(false)}
        onSent={() => setEmailOpen(false)}
      />
    </main>
  );
}

export default AdminScheduleDetailPage;