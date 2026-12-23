"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { goBackOr } from "@/utils/navigation";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/app/admin/campaigns/components/ToastProvider";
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
  const canRetrySchedule = useHasPermission("schedules.write");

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
        const res = await getAdminScheduleByDonationId(donationId);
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
  }, [donationId, refreshKey]);

  const schedule = payload?.schedule && typeof payload.schedule === "object" ? payload.schedule : payload?.data?.schedule || payload?.schedule || null;
  const allocatedCauses = payload?.allocatedCauses || null;
  const stats = payload?.stats || null;
  const recentActivity = Array.isArray(payload?.recentActivity) ? payload.recentActivity : [];
  const paymentHistory = payload?.paymentHistory || null;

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
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <ScheduleDetailHeader
        schedule={schedule}
        loading={loading}
        onBack={() => goBackOr(router, "/admin/schedules")}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <ScheduleDonorCard schedule={schedule} loading={loading} />
          <ScheduleDetailsCard schedule={schedule} stats={stats} loading={loading} />
          <ScheduleAllocatedCausesCard
            allocatedCauses={allocatedCauses}
            loading={loading}
            currency={String(schedule?.currency || "USD")}
          />
          <ScheduleRecentActivityCard items={recentActivity} loading={loading} />
        </div>

        <div className="space-y-5">
          <ScheduleStatsCard stats={stats} loading={loading} currency={String(schedule?.currency || "USD")} />
          <ScheduleAdminActionsCard
            schedule={schedule}
            loading={loading}
            onCancel={() => setCancelConfirmOpen(true)}
            cancelLoading={cancelLoading}
            onEmailDonor={() => setEmailOpen(true)}
          />
        </div>
      </div>

      <SchedulePaymentHistoryTable
        paymentHistory={paymentHistory}
        loading={loading}
        canRetry={canRetrySchedule}
        retryingId={retryingId}
        onRetry={handleRetry}
        openEnded={schedule?.openEnded === true}
      />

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