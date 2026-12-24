"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
import {
  getAdminDonorActivity,
  getAdminDonorBreakdown,
  getAdminDonorByKey,
  getAdminDonorDonations,
  getAdminDonorSchedules,
  updateAdminDonorStatus,
} from "@/services/admin";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import ConfirmDialog from "@/app/admin/campaigns/components/ConfirmDialog";
import SendDonorEmailModal from "../components/SendDonorEmailModal";
import DonorDetailHeader from "../components/DonorDetailHeader";
import DonorGivingSummaryCard from "../components/DonorGivingSummaryCard";
import DonorActionsPanel from "../components/DonorActionsPanel";
import DonorProfileCard from "../components/DonorProfileCard";
import DonorSchedulesCard from "../components/DonorSchedulesCard";
import DonorDonationsTable from "../components/DonorDonationsTable";
import DonorFundBreakdownCard from "../components/DonorFundBreakdownCard";
import DonorActivityTimeline from "../components/DonorActivityTimeline";
import EditDonorProfileModal from "../components/EditDonorProfileModal";
import DonorRecurringPaymentsPanel from "../components/DonorRecurringPaymentsPanel";
import DonorPaymentHistoryPanel from "../components/DonorPaymentHistoryPanel";
import DonorActivityPanel from "../components/DonorActivityPanel";

const TAB_VALUES = ["overview", "recurring", "payments", "activity"];
const TAB_ITEMS = [
  { value: "overview", label: "Overview" },
  { value: "recurring", label: "Recurring Payments" },
  { value: "payments", label: "Payment History" },
  { value: "activity", label: "Activity" },
];

function decodeDonorKey(param) {
  const v = Array.isArray(param) ? param[0] : param;
  const s = String(v || "");
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function unwrapArray(res) {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

function unwrapObject(res) {
  if (res?.data && typeof res.data === "object" && !Array.isArray(res.data)) return res.data;
  return res || null;
}

function unwrapSummary(res) {
  return res?.summary || res?.data?.summary || res?.data?.data?.summary || null;
}

function normalizePagination(p) {
  if (!p || typeof p !== "object") return null;
  const page = Number(p?.page ?? p?.currentPage ?? 1);
  const limit = Number(p?.limit ?? p?.pageSize ?? 20);
  const total = Number(p?.total ?? p?.totalItems ?? 0);
  const totalPages = Number(p?.totalPages ?? p?.pages ?? (Number.isFinite(limit) && limit > 0 ? Math.ceil(total / limit) : 1));
  return {
    ...p,
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    total: Number.isFinite(total) && total >= 0 ? total : 0,
    totalPages: Number.isFinite(totalPages) && totalPages > 0 ? totalPages : 1,
  };
}

function unwrapPagination(res) {
  const raw =
    res?.pagination ||
    res?.data?.pagination ||
    res?.data?.data?.pagination ||
    res?.meta?.pagination ||
    res?.data?.meta?.pagination ||
    null;
  return normalizePagination(raw);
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
      ["q", "status", "type", "sort", "order", "page", "limit"].forEach((key) => {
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

  const [donations, setDonations] = useState({ data: [], pagination: null, summary: null });
  const [activity, setActivity] = useState({ data: [], pagination: null });
  const [breakdown, setBreakdown] = useState(null);
  const [sectionLoading, setSectionLoading] = useState({ donations: true, activity: true, breakdown: true });
  const [sectionErrors, setSectionErrors] = useState({});

  const [schedulesStatus, setSchedulesStatus] = useState("active");
  const [schedules, setSchedules] = useState({ data: [], summary: null, pagination: null });
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [schedulesError, setSchedulesError] = useState("");

  const [retryToken, setRetryToken] = useState({
    core: 0,
    donations: 0,
    activity: 0,
    breakdown: 0,
    schedules: 0,
  });

  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [confirmStatusLoading, setConfirmStatusLoading] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [tab, setTab] = useState("overview");
  const [visitedTabs, setVisitedTabs] = useState({ overview: true });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const syncFromUrl = () => {
      const raw = new URLSearchParams(window.location.search).get("tab");
      const next = TAB_VALUES.includes(raw) ? raw : "overview";
      setTab(next);
      setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const changeTab = useCallback((next) => {
    if (!TAB_VALUES.includes(next) || next === tab) return;
    setTab(next);
    setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    if (next === "overview") sp.delete("tab");
    else sp.set("tab", next);
    const qs = sp.toString();
    window.history.pushState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [tab]);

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

  function retryAllSections() {
    setRetryToken((prev) => ({
      core: prev.core + (donorError ? 1 : 0),
      donations: prev.donations + (sectionErrors.donations ? 1 : 0),
      activity: prev.activity + (sectionErrors.activity ? 1 : 0),
      breakdown: prev.breakdown + (sectionErrors.breakdown ? 1 : 0),
      schedules: prev.schedules + (schedulesError ? 1 : 0),
    }));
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

    async function loadDonations() {
      setSectionLoading((prev) => ({ ...prev, donations: true }));
      setSectionErrors((prev) => ({ ...prev, donations: "" }));
      try {
        const res = await getAdminDonorDonations(donorKey, { page: "1", limit: "10", sort: "createdAt", order: "desc" });
        if (!alive) return;
        setDonations({
          data: unwrapArray(res),
          pagination: unwrapPagination(res),
          summary: unwrapSummary(res),
        });
      } catch (e) {
        if (!alive) return;
        setSectionErrors((prev) => ({ ...prev, donations: e?.message || "Failed to load payments." }));
        setDonations({ data: [], pagination: null, summary: null });
      } finally {
        if (alive) setSectionLoading((prev) => ({ ...prev, donations: false }));
      }
    }

    loadDonations();
    return () => {
      alive = false;
    };
  }, [donorKey, retryToken.donations]);

  useEffect(() => {
    let alive = true;
    if (!donorKey) return;

    async function loadActivity() {
      setSectionLoading((prev) => ({ ...prev, activity: true }));
      setSectionErrors((prev) => ({ ...prev, activity: "" }));
      try {
        const res = await getAdminDonorActivity(donorKey);
        if (!alive) return;
        setActivity({ data: unwrapArray(res), pagination: unwrapPagination(res) });
      } catch (e) {
        if (!alive) return;
        setSectionErrors((prev) => ({ ...prev, activity: e?.message || "Failed to load activity." }));
        setActivity({ data: [], pagination: null });
      } finally {
        if (alive) setSectionLoading((prev) => ({ ...prev, activity: false }));
      }
    }

    loadActivity();
    return () => {
      alive = false;
    };
  }, [donorKey, retryToken.activity]);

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

  useEffect(() => {
    let alive = true;
    if (!donorKey) return;

    async function loadSchedules() {
      setSchedulesLoading(true);
      setSchedulesError("");
      try {
        const res = await getAdminDonorSchedules(donorKey, { status: schedulesStatus });
        if (!alive) return;
        setSchedules({
          data: unwrapArray(res),
          summary: unwrapSummary(res),
          pagination: unwrapPagination(res),
        });
      } catch (e) {
        if (!alive) return;
        setSchedulesError(e?.message || "Failed to load recurring payments.");
      } finally {
        if (alive) setSchedulesLoading(false);
      }
    }

    loadSchedules();
    return () => {
      alive = false;
    };
  }, [donorKey, schedulesStatus, retryToken.schedules]);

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
    donations.data.length > 0 ||
    schedules.data.length > 0 ||
    (Array.isArray(breakdown?.funds) && breakdown.funds.length > 0);
  const givingLoading =
    donorLoading ||
    (sectionLoading.donations && donations.data.length === 0) ||
    (sectionLoading.breakdown && !breakdown) ||
    (schedulesLoading && schedules.data.length === 0);
  const showActivity =
    givingLoading || hasGivingHistory || activity.data.length > 0 || Boolean(sectionErrors.activity);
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

      <AdminTabBar
        items={TAB_ITEMS}
        value={tab}
        onChange={changeTab}
        ariaLabel="Donor sections"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className={tab === "overview" ? "space-y-5" : "hidden"}>
            {givingLoading || hasGivingHistory ? (
              <>
                {sectionErrors.breakdown ? (
                  <SectionError message={sectionErrors.breakdown} onRetry={() => retrySection("breakdown")} />
                ) : (
                  <DonorFundBreakdownCard
                    breakdown={breakdown}
                    loading={donorLoading || (sectionLoading.breakdown && !breakdown)}
                  />
                )}

                {showActivity ? (
                  sectionErrors.activity ? (
                    <SectionError message={sectionErrors.activity} onRetry={() => retrySection("activity")} />
                  ) : (
                    <DonorActivityTimeline
                      activity={activity}
                      loading={donorLoading || (sectionLoading.activity && activity.data.length === 0)}
                      onViewAll={() => changeTab("activity")}
                    />
                  )
                ) : null}

                {schedulesError ? (
                  <SectionError message={schedulesError} onRetry={() => retrySection("schedules")} />
                ) : (
                  <DonorSchedulesCard
                    schedules={schedules}
                    loading={donorLoading || (schedulesLoading && schedules.data.length === 0)}
                    refreshing={schedulesLoading && schedules.data.length > 0}
                    status={schedulesStatus}
                    onStatusChange={setSchedulesStatus}
                    onViewAll={() => changeTab("recurring")}
                  />
                )}

                {sectionErrors.donations ? (
                  <SectionError message={sectionErrors.donations} onRetry={() => retrySection("donations")} />
                ) : (
                  <DonorDonationsTable
                    donations={donations}
                    loading={donorLoading || (sectionLoading.donations && donations.data.length === 0)}
                    onViewAll={() => changeTab("payments")}
                  />
                )}
              </>
            ) : (
              <Card className="ring-0">
                <Empty className="border-0 py-10">
                  <EmptyDescription>No giving history yet.</EmptyDescription>
                </Empty>
              </Card>
            )}
          </div>

          {visitedTabs.recurring ? (
            <div className={tab === "recurring" ? "" : "hidden"}>
              <DonorRecurringPaymentsPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}

          {visitedTabs.payments ? (
            <div className={tab === "payments" ? "" : "hidden"}>
              <DonorPaymentHistoryPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}

          {visitedTabs.activity ? (
            <div className={tab === "activity" ? "" : "hidden"}>
              <DonorActivityPanel donorKey={donorKey} onParamsChange={updateUrlParams} />
            </div>
          ) : null}
        </div>

        <div className="space-y-5">
          <DonorGivingSummaryCard donor={donor} stats={stats} schedulesSummary={schedules?.summary} loading={donorLoading} />
          <DonorProfileCard donor={donor} loading={donorLoading} onEdit={() => setEditOpen(true)} />
          <DonorActionsPanel
            donor={donor}
            loading={donorLoading}
            onToggleStatus={() => setConfirmStatusOpen(true)}
          />
        </div>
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
