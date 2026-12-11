"use client";

import { Plus } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

const DonorsHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Donor Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">View and manage all donors on the platform</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="donors,guest_donors" />

        <Button onClick={onCreate} className="gap-2">
          <Plus />
          Add Donor
        </Button>

        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
};
export default DonorsHeader;
