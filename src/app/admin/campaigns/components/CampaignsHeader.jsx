"use client";

import { Plus } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button } from "@/components/ui/button";

const CampaignsHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="flex items-start justify-between gap-3 md:block">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            <span className="sm:hidden">Campaigns</span>
            <span className="hidden sm:inline">Fundraising Campaigns</span>
          </h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
            Manage and monitor all fundraising campaigns
          </p>
        </div>
        <div className="flex shrink-0 items-center md:hidden">
          <AdminHeaderActions admin={admin} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:gap-3">
        <div className="order-1 flex items-center md:order-1">
          <DataExportLink tables="campaigns" />
        </div>

        <Button onClick={onCreate} className="order-2 gap-2 md:order-2">
          <Plus />
          Create Campaign
        </Button>

        <div className="hidden items-center md:order-3 md:flex">
          <AdminHeaderActions admin={admin} />
        </div>
      </div>
    </div>
  );
}
export default CampaignsHeader;
