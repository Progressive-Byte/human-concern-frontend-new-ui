"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, DollarSign } from "lucide-react";
import DashboardHeader from "@/components/layout/DashboardHeader";
import StatCard from "./components/StatCard";
import RecentDonationsCard from "./components/RecentDonationsCard";
import FundBreakdownCard from "./components/FundBreakdownCard";
import ActiveSchedulesCard from "./components/ActiveSchedulesCard";
import ActionRequiredBanner from "@/components/dashboard/ActionRequiredBanner";
import { getUserDashboard, getUserSchedules } from "@/services/donationService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/utils/helpers";

function formatShortDate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

const DashboardPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [allSchedules, setAllSchedules] = useState([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [dashRes, schedRes] = await Promise.allSettled([
          getUserDashboard({ recentLimit: "3", schedulesLimit: "3", distributionLimit: "6" }),
          getUserSchedules({ page: "1", limit: "100", q: "" }),
        ]);
        if (!alive) return;
        if (dashRes.status === "fulfilled") {
          setData(dashRes.value?.data?.data || dashRes.value?.data || null);
        } else {
          setData(null);
          setError(dashRes.reason?.message || "Failed to load dashboard.");
        }
        if (schedRes.status === "fulfilled") {
          const schedData = schedRes.value?.data?.data || schedRes.value?.data || {};
          setAllSchedules(Array.isArray(schedData?.items) ? schedData.items : []);
        } else {
          setAllSchedules([]);
        }
      } catch (e) {
        if (!alive) return;
        setData(null);
        setAllSchedules([]);
        setError(e?.message || "Failed to load dashboard.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const kpis = data?.kpis || {};
  const recentItems = Array.isArray(data?.recentDonations?.items) ? data.recentDonations.items : [];
  const distributionItems = Array.isArray(data?.fundBreakdown?.distributionOverview?.items)
    ? data.fundBreakdown.distributionOverview.items
    : [];
  const schedulesItems = Array.isArray(data?.activeSchedulesList?.items)
    ? data.activeSchedulesList.items
    : [];

  const stats = useMemo(() => {
    const currency = kpis?.currency || "USD";
    const totalDonated = Number(kpis?.totalDonated ?? 0);
    const activeSchedules = Number(kpis?.activeSchedules ?? 0);
    const nextPayment = kpis?.nextScheduledPayment || null;
    const nextAmount = nextPayment ? Number(nextPayment.amount ?? 0) : 0;
    const nextCurrency = nextPayment?.currency || currency;
    const nextDue = nextPayment?.dueDate || "";

    return [
      {
        label: "Total Donated",
        value: formatCurrency(totalDonated, currency),
        hint: "Collected payments",
        icon: DollarSign,
      },
      {
        label: "Active Schedules",
        value: String(activeSchedules),
        hint: "Recurring donations",
        icon: CalendarDays,
      },
      {
        label: "Next Payment",
        value: nextPayment ? formatCurrency(nextAmount, nextCurrency) : "—",
        hint: nextPayment ? formatShortDate(nextDue) : "No upcoming payment",
        icon: Clock,
      },
    ];
  }, [kpis]);

  const recentDonations = useMemo(
    () =>
      recentItems.map((it, idx) => ({
        id: String(it?.donationId || idx),
        title: String(it?.title || "").trim() || "Donation",
        date: formatShortDate(it?.date),
        amount: Number(it?.amount ?? 0),
        currency: String(it?.currency || kpis?.currency || "USD"),
        cause: String(it?.causes?.[0]?.label || "").trim() || "—",
        addons: Array.isArray(it?.addons) ? it.addons : [],
      })),
    [recentItems, kpis?.currency],
  );

  const fundBreakdown = useMemo(
    () =>
      distributionItems.slice(0, 6).map((it, idx) => ({
        label: String(it?.label || "").trim() || String(it?.key || "").trim() || `Item ${idx + 1}`,
        amount: Number(it?.amount ?? 0),
        percent: Number(it?.percentOfTotal ?? 0),
      })),
    [distributionItems],
  );

  const activeSchedules = useMemo(
    () =>
      schedulesItems.map((s, idx) => {
        const nextPayment = s?.nextPayment || {};
        return {
          id: String(s?.donationId || idx),
          title: String(s?.title || "").trim() || "Schedule",
          frequency: String(s?.frequencyLabel || "").trim() || "—",
          amount: Number(nextPayment?.amount ?? 0),
          currency: String(nextPayment?.currency || kpis?.currency || "USD"),
          next: formatShortDate(nextPayment?.dueDate),
        };
      }),
    [schedulesItems, kpis?.currency],
  );

  const schedulesForBanner = useMemo(() => {
    const seen = new Set();
    const merged = [];
    [...allSchedules, ...schedulesItems].forEach((s) => {
      const key = String(s?.scheduleId || s?.donationId || s?.id || Math.random());
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(s);
      }
    });
    return merged;
  }, [allSchedules, schedulesItems]);

  return (
    <>
      <DashboardHeader />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        {!loading && <ActionRequiredBanner schedules={schedulesForBanner} />}

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-[104px] rounded-xl" />
              ))
            : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <RecentDonationsCard loading={loading} donations={recentDonations} />
          <FundBreakdownCard
            loading={loading}
            items={fundBreakdown}
            currency={kpis?.currency || "USD"}
          />
        </div>

        <ActiveSchedulesCard loading={loading} schedules={activeSchedules} />
      </div>
    </>
  );
};

export default DashboardPage;
