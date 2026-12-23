"use client";

import Link from "next/link";
import { Download, Shield } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { buttonVariants, Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function ActionSkeleton() {
  return (
    <Card className="hc-animate-fade-up gap-0 p-5 ring-0">
      <Skeleton className="h-5 w-40 rounded-md" />
      <div className="mt-4 flex flex-col gap-3">
        <Skeleton className="h-8 rounded-lg" />
      </div>
    </Card>
  );
}

const DonorActionsPanel = ({ donor, loading, onToggleStatus }) => {
  const { admin } = useAdminAuth();
  const canExportData = adminHasPermission(admin, "data.export");

  if (loading) return <ActionSkeleton />;

  const active = String(donor?.status || "").toLowerCase() === "active";
  const isRegistered = String(donor?.donorType || donor?.type || "").toLowerCase() === "user";

  return (
    <Card className="hc-animate-fade-up gap-0 p-5 ring-0">
      <CardHeader className="p-0">
        <CardTitle className="text-base">Admin Actions</CardTitle>
      </CardHeader>

      <CardContent className="mt-4 flex flex-col gap-3 p-0">
        {isRegistered ? (
          <Button variant="secondary" className="w-full justify-start gap-2" onClick={onToggleStatus}>
            <Shield />
            {active ? "Suspend Donor" : "Activate Donor"}
          </Button>
        ) : (
          <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            Account status changes apply to registered donors only.
          </p>
        )}


        {canExportData ? (
          <Link href="/admin/data-export?tables=donors,guest_donors" className={buttonVariants({ variant: "secondary", className: "w-full justify-start gap-2" })}>
            <Download />
            Open donor data export
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
};
export default DonorActionsPanel;
