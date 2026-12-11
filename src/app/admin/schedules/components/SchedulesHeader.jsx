"use client";

import { RefreshCw } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

const SchedulesHeader = ({ onRefresh, refreshing = false }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Recurring Payments</h1>
        <p className="mt-1 text-sm text-muted-foreground">View and manage all donor recurring payments</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="schedule_revisions,transactions" />

        <Button variant="outline" onClick={onRefresh} disabled={refreshing} className="gap-2">
          <RefreshCw className={refreshing ? "animate-spin" : ""} />
          Refresh
        </Button>

        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
};
export default SchedulesHeader;
