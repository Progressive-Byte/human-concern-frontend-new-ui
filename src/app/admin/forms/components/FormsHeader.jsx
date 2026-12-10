"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Button, buttonVariants } from "@/components/ui/button";

const FormsHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Forms</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage campaign forms across the platform</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="campaign_forms" />

        <Link
          href="/admin/forms/thank-you-appeals"
          className={buttonVariants({ variant: "outline" })}
        >
          Thank-you appeals
        </Link>

        <Button onClick={onCreate} className="gap-2">
          <Plus />
          Create Form
        </Button>

        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
}
export default FormsHeader;
