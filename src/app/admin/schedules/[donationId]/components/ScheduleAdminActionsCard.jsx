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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Admin Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {donorKey ? (
          <Link
            href={`/admin/donors/${encodeURIComponent(donorKey)}`}
            className={buttonVariants({ className: "w-full" })}
          >
            View full details
          </Link>
        ) : (
          <Button disabled className="w-full">
            View full details
          </Button>
        )}

        <Button
          variant="outline"
          className="w-full"
          disabled={!donorKey || !canEmailDonor || loading}
          onClick={() => onEmailDonor?.()}
        >
          Email donor
        </Button>

        <Button
          variant="destructive"
          className="w-full"
          disabled={!canCancel || loading || cancelLoading}
          onClick={onCancel}
        >
          {cancelLoading ? "Cancelling..." : "Cancel recurring"}
        </Button>

        {canExportData ? (
          <Link
            href="/admin/data-export?tables=schedule_revisions,transactions,donations"
            className={buttonVariants({ variant: "outline", className: "w-full" })}
          >
            Export data
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
};

export default ScheduleAdminActionsCard;
