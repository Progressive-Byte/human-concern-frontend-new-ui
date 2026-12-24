"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ScheduleAdminActionsCard = ({ schedule, loading = false, onCancel, cancelLoading = false, onEmailDonor }) => {
  const { admin } = useAdminAuth();
  const canExportData = adminHasPermission(admin, "data.export");
  const canEmailDonor = adminHasPermission(admin, "donors.email");
  const status = useMemo(() => String(schedule?.scheduleStatus || "").toLowerCase(), [schedule]);
  const canCancel = status === "active";
  const donorKey = String(schedule?.donorDisplay?.key || "").trim();
  const emailDisabled = !donorKey || !canEmailDonor || loading;
  const cancelDisabled = !canCancel || loading || cancelLoading;
  const emailReason = !donorKey
    ? "No donor profile is available."
    : !canEmailDonor
      ? "You do not have permission to email donors."
      : "";
  const cancelReason = !canCancel
    ? "Only active recurring payments can be cancelled."
    : "";

  return (
    <Card className="ring-0">
      <CardHeader>
        <CardTitle>Admin actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full"
            disabled={emailDisabled}
            onClick={() => onEmailDonor?.()}
          >
            Email donor
          </Button>
          {emailReason ? <p className="text-xs text-muted-foreground">{emailReason}</p> : null}

          <Button
            variant="outline"
            className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={cancelDisabled}
            onClick={onCancel}
          >
            {cancelLoading ? "Cancelling..." : "Cancel recurring"}
          </Button>
          {cancelReason ? <p className="text-xs text-muted-foreground">{cancelReason}</p> : null}
        </div>

        {canExportData ? (
          <Link
            href="/admin/data-export?tables=schedule_revisions,transactions,donations"
            className={buttonVariants({ variant: "outline", className: "w-full" })}
          >
            Open data export
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
};

export default ScheduleAdminActionsCard;
