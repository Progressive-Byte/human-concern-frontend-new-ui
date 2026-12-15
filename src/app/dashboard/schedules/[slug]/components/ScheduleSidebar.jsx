"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { EditIcon, PauseIcon, PlayIcon } from "@/components/common/SvgIcon";
import { ScheduleActionModal } from "@/components/common/ScheduleActionModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pauseUserSchedule, resumeUserSchedule, cancelUserSchedule } from "@/services/donationService";
import { openScheduleEditSession } from "@/services/scheduleEditSession";
import { formatCurrency } from "@/utils/helpers";

export function ScheduleSidebar({ loading, totalDonated, currency, nextShort, frequency, nextAmount, statusKey, scheduleId, onPauseResume, onCancel, canModifySchedule = true }) {
  const router = useRouter();
  const [editLoading, setEditLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // "pause" | "resume" | "cancel" | null
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  const isActive = String(statusKey || "").toLowerCase() === "active";
  const isPaused = String(statusKey || "").toLowerCase() === "paused";
  const canEdit = isActive && canModifySchedule !== false;
  const canPauseResume = isActive || isPaused;
  const canCancel = isActive || isPaused;

  const openModal = (mode) => { setModalError(""); setActiveModal(mode); };
  const closeModal = () => { if (!modalLoading) setActiveModal(null); };

  const handleEdit = async () => {
    if (editLoading || !scheduleId) return;
    setEditLoading(true);
    try {
      await openScheduleEditSession(scheduleId, router);
    } catch (e) {
      console.error("Schedule edit failed:", e?.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handlePauseClick = () => {
    if (!canPauseResume || modalLoading || !scheduleId) return;
    openModal(isActive ? "pause" : "resume");
  };

  const handleModalConfirm = async (value) => {
    setModalLoading(true);
    setModalError("");
    try {
      if (activeModal === "pause") {
        await pauseUserSchedule(scheduleId, value);
        onPauseResume?.();
      } else if (activeModal === "resume") {
        await resumeUserSchedule(scheduleId, value);
        onPauseResume?.();
      } else if (activeModal === "cancel") {
        await cancelUserSchedule(scheduleId, value);
        onCancel?.();
      }
      setActiveModal(null);
    } catch (e) {
      setModalError(e?.message || "Something went wrong. Please try again.");
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <Card className="w-full overflow-hidden">
      {loading ? (
        <CardContent className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-16 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
        </CardContent>
      ) : (
        <CardContent className="space-y-0">
          <div className="rounded-lg border bg-muted/50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Donated on This Plan</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{formatCurrency(totalDonated, currency)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Total for this recurring donation</p>
          </div>

          <div className="border-b py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Next Donation</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{nextShort}</p>
            <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
              <span>{frequency}</span>
              <span className="font-semibold text-foreground">{formatCurrency(nextAmount, currency)}</span>
            </div>
          </div>

          <div className="pb-2 pt-4">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Actions</p>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start"
                disabled={!canEdit || editLoading}
                onClick={handleEdit}
              >
                {editLoading ? <Loader2 className="size-4 animate-spin" /> : EditIcon}
                {editLoading ? "Loading..." : "Edit Schedule"}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full justify-start"
                disabled={!canPauseResume || modalLoading}
                onClick={handlePauseClick}
              >
                {modalLoading && (activeModal === "pause" || activeModal === "resume") ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : isActive ? PauseIcon : PlayIcon}
                {modalLoading && activeModal === "pause"
                  ? "Pausing…"
                  : modalLoading && activeModal === "resume"
                    ? "Resuming…"
                    : isActive
                      ? "Pause Schedule"
                      : "Resume Schedule"}
              </Button>

              <Button
                type="button"
                variant="destructive"
                className="w-full justify-start"
                disabled={!canCancel || modalLoading}
                onClick={() => canCancel && !modalLoading && openModal("cancel")}
              >
                {modalLoading && activeModal === "cancel" ? <Loader2 className="size-4 animate-spin" /> : null}
                {modalLoading && activeModal === "cancel" ? "Cancelling…" : "Cancel Schedule"}
              </Button>

              {modalError && !activeModal ? (
                <p className="px-1 text-xs text-destructive">{modalError}</p>
              ) : null}

              <ScheduleActionModal
                mode={activeModal}
                open={activeModal !== null}
                onClose={closeModal}
                onConfirm={handleModalConfirm}
                loading={modalLoading}
                error={modalError}
              />
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
