"use client";

import Link from "next/link";
import { Download, FileText, Mail, Pencil, Shield, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { buttonVariants, Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function ActionSkeleton() {
  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-5">
      <Skeleton className="h-5 w-40 rounded-md" />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-8 rounded-lg" />
        ))}
      </div>
    </Card>
  );
}

const DonorActionsPanel = ({ donor, loading, onSendEmail, onToggleStatus, onEditProfile }) => {
  const { admin } = useAdminAuth();
  const canExportData = adminHasPermission(admin, "data.export");

  if (loading) return <ActionSkeleton />;

  const active = String(donor?.status || "").toLowerCase() === "active";

  return (
    <Card className="hc-animate-fade-up hc-hover-lift gap-0 p-5">
      <CardHeader className="p-0">
        <CardTitle className="text-base">Admin Actions</CardTitle>
      </CardHeader>

      <CardContent className="mt-4 grid grid-cols-1 gap-3 p-0 md:grid-cols-2">
        <Button variant="secondary" className="w-full justify-start gap-2" onClick={onSendEmail}>
          <Mail />
          Send Email
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-2" onClick={onToggleStatus}>
          <Shield />
          {active ? "Suspend Account" : "Activate Account"}
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-2" disabled>
          <FileText />
          Generate Report
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-2" onClick={onEditProfile} disabled={!onEditProfile}>
          <Pencil />
          Edit Profile
        </Button>
        <Button variant="secondary" className="w-full justify-start gap-2" disabled>
          <Trash2 />
          Delete Account
        </Button>

        {canExportData ? (
          <Link href="/admin/data-export?tables=donors,guest_donors" className={buttonVariants({ variant: "secondary", className: "w-full justify-start gap-2" })}>
            <Download />
            Export Data
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
};
export default DonorActionsPanel;
