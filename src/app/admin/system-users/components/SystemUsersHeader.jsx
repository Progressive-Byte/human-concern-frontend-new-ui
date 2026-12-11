"use client";

import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = [
  { key: "users", label: "Users" },
  { key: "roles", label: "Roles & Permissions" },
];

const SystemUsersHeader = ({ tab, onTabChange, showRolesTab = true }) => {
  const { admin } = useAdminAuth();
  const tabs = TABS.filter((t) => (t.key === "roles" ? showRolesTab : true));

  return (
    <div className="hc-animate-fade-up space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">System Users.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage platform/admin accounts, their roles and permissions. These users are separate from donors.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AdminHeaderActions admin={admin} />
        </div>
      </div>

      <Tabs value={tab} onValueChange={onTabChange} className="w-full overflow-x-auto sm:w-auto">
        <TabsList className="w-max">
          {tabs.map((t) => (
            <TabsTrigger key={t.key} value={t.key}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
};

export default SystemUsersHeader;
