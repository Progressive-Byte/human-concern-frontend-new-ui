"use client";

import { Plus } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

const CausesHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Donation Causes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create and manage donation causes</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="causes" />

        <Button onClick={onCreate} className="gap-2">
          <Plus />
          Create Cause
        </Button>

        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
}
export default CausesHeader;
