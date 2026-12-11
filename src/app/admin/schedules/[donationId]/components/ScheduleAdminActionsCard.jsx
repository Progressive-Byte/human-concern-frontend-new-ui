"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Settings } from "lucide-react";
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
    <Card className="hc-animate-fade-up hc-hover-lift gap-0">
      <CardHeader className="px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Settings className="size-4 text-muted-foreground" />
          Admin Actions
        </CardTitle>
      </CardHeader>
      <div className="border-t" />

      <CardContent className="space-y-2 px-5 py-4">
        {donorKey ? (
          <Link
            href={`/admin/donors/${encodeURIComponent(donorKey)}`}
            className={buttonVariants({ className: "w-full" })}
          >
            View Full Details
          </Link>
        ) : (
          <Button disabled className="w-full">
            View Full Details
          </Button>
        )}

        <Button
          variant="outline"
          className="w-full"
          disabled={!donorKey || !canEmailDonor || loading}
          onClick={() => onEmailDonor?.()}
        >
          Email Donor
        </Button>

        <Button
          variant="destructive"
          className="w-full"
          disabled={!canCancel || loading || cancelLoading}
          onClick={onCancel}
        >
          {cancelLoading ? "Cancelling..." : "Cancel Recurring"}
        </Button>

        {canExportData ? (
          <Link
            href="/admin/data-export?tables=schedule_revisions,transactions,donations"
            className={buttonVariants({ variant: "outline", className: "w-full" })}
          >
            Export Data
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
};
export default ScheduleAdminActionsCard;
