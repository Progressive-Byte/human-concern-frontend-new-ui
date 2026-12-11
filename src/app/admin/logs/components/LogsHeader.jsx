"use client";

import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";

const LogsHeader = () => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">Audit log entries for admin actions and requests</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="audit_logs" />
        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
};

export default LogsHeader;
