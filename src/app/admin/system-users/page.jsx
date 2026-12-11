"use client";

import { useState } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { AlertIcon } from "@/components/common/SvgIcon";
import { Alert, AlertDescription } from "@/components/ui/alert";
import SystemUsersHeader from "./components/SystemUsersHeader";
import UsersTab from "./components/UsersTab";
import RolesTab from "./components/RolesTab";

const AdminSystemUsersPage = () => {
  const { admin } = useAdminAuth();
  const canReadUsers = adminHasPermission(admin, "users.read");
  const canReadRoles = adminHasPermission(admin, "roles.read");

  const [tab, setTab] = useState("users");

  if (!canReadUsers) {
    return (
      <main className="min-w-0 space-y-6 p-4 md:p-6">
        <div className="hc-animate-fade-up">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">System Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">Permission required to view this page.</p>
        </div>
        <Alert className="border-amber-200 bg-amber-50 text-amber-800">
          <AlertIcon size={16} />
          <AlertDescription className="text-amber-800">
            You do not have the `users.read` permission to access this area.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <SystemUsersHeader tab={tab} onTabChange={setTab} showRolesTab={canReadRoles} />

      {tab === "roles" && canReadRoles ? <RolesTab /> : <UsersTab />}
    </main>
  );
};

export default AdminSystemUsersPage;
