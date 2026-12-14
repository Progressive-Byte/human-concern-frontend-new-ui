"use client";

import { useEffect, useMemo, useState } from "react";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { getUserSchedules } from "@/services/donationService";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import ScheduleCard from "./components/ScheduleCard";

function formatDate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return "";
  }
}

const SchedulesPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getUserSchedules({ page: "1", limit: "50", q: "" });
        if (!alive) return;
        const data = res?.data?.data || res?.data || {};
        setItems(Array.isArray(data?.items) ? data.items : []);
      } catch (e) {
        if (!alive) return;
        setItems([]);
        setError(e?.message || "Failed to load schedules.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const schedules = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    return list.map((s, idx) => {
      const scheduleId = String(s?.scheduleId || "");
      const title = String(s?.title || "").trim() || "Schedule";
      const statusKey = String(s?.status?.key || "").trim().toLowerCase();
      const statusLabel = String(s?.status?.label || "").trim() || "—";
      const frequency = String(s?.frequencyLabel || "").trim() || "—";
      const cause = String(s?.causeTag?.label || "").trim() || "—";
      const started = formatDate(s?.startedAt) || "—";
      const next = formatDate(s?.nextDonation?.date) || "—";
      const amount = Number(s?.installmentAmount ?? 0);
      const currency = String(s?.currency || "USD");
      const totalDonated = Number(s?.totalDonated ?? 0);
      return {
        id: scheduleId || String(idx),
        slug: scheduleId || String(idx),
        title,
        amount,
        currency,
        frequency,
        cause,
        started,
        next,
        totalDonated,
        statusKey,
        status: statusLabel,
        canModifySchedule: s?.canModifySchedule !== false,
      };
    });
  }, [items]);

  return (
    <>
      <DashboardHeader
        title="Recurring Schedules"
        subtitle="Manage your recurring donation schedules"
      />

      <div className="flex-1 space-y-4 p-4 md:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))
        ) : schedules.length === 0 ? (
          <Empty className="border-0 bg-card p-10">
            <EmptyHeader>
              <EmptyTitle>No schedules found.</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          schedules.map((s) => {
            const isActive = String(s.statusKey) === "active";
            const isPaused = String(s.statusKey) === "paused";
            const isCancelled = String(s.statusKey) === "cancelled";
            const isCompleted = String(s.statusKey) === "completed";
            return (
              <ScheduleCard
                key={s.id}
                s={s}
                isActive={isActive}
                isPaused={isPaused}
                isCancelled={isCancelled}
                isCompleted={isCompleted}
                canModifySchedule={s.canModifySchedule}
                onPauseResume={(newStatus) =>
                  setItems((prev) =>
                    prev.map((item) =>
                      String(item.scheduleId) === s.id
                        ? {
                            ...item,
                            status: {
                              key: newStatus,
                              label: newStatus.charAt(0).toUpperCase() + newStatus.slice(1),
                            },
                          }
                        : item,
                    ),
                  )
                }
                onCancel={() =>
                  setItems((prev) =>
                    prev.map((item) =>
                      String(item.scheduleId) === s.id
                        ? { ...item, status: { key: "cancelled", label: "Cancelled" } }
                        : item,
                    ),
                  )
                }
              />
            );
          })
        )}
      </div>
    </>
  );
};

export default SchedulesPage;
