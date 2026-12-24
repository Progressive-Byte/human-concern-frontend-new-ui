"use client";

import { Plus } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

const DesignationsHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="flex items-start justify-between gap-3 md:block">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Designations</h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
            Create and manage designation codes and names
          </p>
        </div>
        <div className="flex shrink-0 items-center md:hidden">
          <AdminHeaderActions admin={admin} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:gap-3">
        <DataExportLink tables="designations" />

        <Button onClick={onCreate} className="gap-2">
          <Plus />
          Create Designation
        </Button>

        <div className="hidden md:flex">
          <AdminHeaderActions admin={admin} />
        </div>
      </div>
    </div>
  );
};

export default DesignationsHeader;
