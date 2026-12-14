"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Ban, Eye, Loader2, Pause, Pencil, Play } from "lucide-react";
import { ScheduleActionModal } from "@/components/common/ScheduleActionModal";
import { Button, buttonVariants } from "@/components/ui/button";
import { openScheduleEditSession } from "@/services/scheduleEditSession";
import {
  pauseUserSchedule,
  resumeUserSchedule,
  cancelUserSchedule,
} from "@/services/donationService";

const ActionButtons = ({
  isActive,
  isPaused,
  isCancelled,
  isCompleted,
  slug,
  onPauseResume,
  onCancel,
  canModifySchedule = true,
}) => {
  const router = useRouter();
  const [editLoading, setEditLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // "pause" | "resume" | "cancel" | null
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  const canEdit = isActive && canModifySchedule !== false;
  const canPauseResume = isActive || isPaused;
  const canCancel = isActive || isPaused;

  const openModal = (mode) => {
    setModalError("");
    setActiveModal(mode);
  };
  const closeModal = () => {
    if (!modalLoading) setActiveModal(null);
  };

  const handleEdit = async () => {
    if (!canEdit || editLoading) return;
    setEditLoading(true);
    try {
      await openScheduleEditSession(slug, router);
    } catch (e) {
      console.error("Schedule edit failed:", e?.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handlePauseClick = () => {
    if (!canPauseResume || modalLoading) return;
    openModal(isActive ? "pause" : "resume");
  };

  const handleModalConfirm = async (value) => {
    setModalLoading(true);
    setModalError("");
    try {
      if (activeModal === "pause") {
        await pauseUserSchedule(slug, value);
        onPauseResume?.("paused");
      } else if (activeModal === "resume") {
        await resumeUserSchedule(slug, value);
        onPauseResume?.("active");
      } else if (activeModal === "cancel") {
        await cancelUserSchedule(slug, value);
        onCancel?.("cancelled");
      }
      setActiveModal(null);
    } catch (e) {
      setModalError(e?.message || "Something went wrong. Please try again.");
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        title="Edit"
        aria-label="Edit schedule"
        onClick={canEdit ? handleEdit : undefined}
        disabled={!canEdit || editLoading}
        className="text-muted-foreground hover:bg-blue-50 hover:text-blue-700"
      >
        {editLoading ? <Loader2 className="size-4 animate-spin" /> : <Pencil className="size-4" />}
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        title={isActive ? "Pause" : "Resume"}
        aria-label={isActive ? "Pause schedule" : "Resume schedule"}
        onClick={handlePauseClick}
        disabled={!canPauseResume || modalLoading}
        className={
          isActive
            ? "text-muted-foreground hover:bg-amber-50 hover:text-amber-700"
            : "text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
        }
      >
        {modalLoading && (activeModal === "pause" || activeModal === "resume") ? (
          <Loader2 className="size-4 animate-spin" />
        ) : isActive ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4" />
        )}
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        title="Cancel"
        aria-label="Cancel schedule"
        onClick={() => canCancel && !modalLoading && openModal("cancel")}
        disabled={!canCancel || modalLoading}
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        {modalLoading && activeModal === "cancel" ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Ban className="size-4" />
        )}
      </Button>

      <Link
        href={`/dashboard/schedules/${slug}`}
        title="View"
        aria-label="View schedule"
        className={buttonVariants({ variant: "outline", size: "icon" })}
      >
        <Eye className="size-4" />
      </Link>

      <ScheduleActionModal
        mode={activeModal}
        open={activeModal !== null}
        onClose={closeModal}
        onConfirm={handleModalConfirm}
        loading={modalLoading}
        error={modalError}
      />
    </>
  );
};

export default ActionButtons;
