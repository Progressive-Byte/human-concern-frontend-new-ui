"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import AdminTabBar from "@/app/admin/components/AdminTabBar";
import DataExportLink from "@/app/admin/components/DataExportLink";
import AdminDonationsPage from "@/app/admin/donations/page";
import AdminSchedulesPage from "@/app/admin/schedules/page";
import AdminFundBreakdownPage from "@/app/admin/fund-breakdown/page";
import FinanceAnalyticsTab from "./analytics/FinanceAnalyticsTab";

const FINANCE_TABS = [
  {
    value: "analytics",
    label: "Analytics",
    permission: ["transactions.read", "schedules.read"],
    Component: FinanceAnalyticsTab,
  },
  {
    value: "transactions",
    label: "Transactions",
    permission: "transactions.read",
    exportTables: "donations,transactions",
    Component: AdminDonationsPage,
  },
  {
    value: "recurring-payments",
    label: "Recurring Payments",
    permission: "schedules.read",
    exportTables: "schedule_revisions,transactions",
    Component: AdminSchedulesPage,
  },
  {
    value: "fund-breakdown",
    label: "Fund Breakdown",
    permission: "transactions.read",
    exportTables: "fund_breakdown",
    Component: AdminFundBreakdownPage,
  },
];

const FinancePageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { admin } = useAdminAuth();
  const [selectedTab, setSelectedTab] = useState(() => {
    const requested = String(searchParams.get("tab") || "");
    return FINANCE_TABS.some((tab) => tab.value === requested) ? requested : "analytics";
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const allowedTabs = useMemo(
    () => FINANCE_TABS.filter((tab) => adminHasPermission(admin, tab.permission)),
    [admin]
  );

  const activeTab = allowedTabs.some((tab) => tab.value === selectedTab)
    ? selectedTab
    : allowedTabs[0]?.value || "";

  useEffect(() => {
    const requested = String(searchParams.get("tab") || "");
    if (!requested) {
      const fallback = allowedTabs[0]?.value || "";
      setSelectedTab(fallback);
      return;
    }
    if (!allowedTabs.some((tab) => tab.value === requested)) return;
    setSelectedTab(requested);
  }, [searchParams, allowedTabs]);

  function changeTab(nextTab) {
    setSelectedTab(nextTab);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    router.replace(`/admin/finance?${params.toString()}`, { scroll: false });
  }

  const activeTabConfig = allowedTabs.find((tab) => tab.value === activeTab);

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Finance</h1>
          <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
            Transactions, recurring payments, and fund breakdowns in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DataExportLink tables={activeTabConfig?.exportTables} />

          <Button variant="outline" onClick={() => setRefreshKey((key) => key + 1)} className="gap-2">
            <RefreshCw />
            Refresh
          </Button>

          <AdminHeaderActions admin={admin} />
        </div>
      </div>

      {allowedTabs.length === 0 ? (
        <Alert variant="destructive">
          <AlertDescription>You do not have permission to view finance data.</AlertDescription>
        </Alert>
      ) : (
        <Tabs value={activeTab} onValueChange={changeTab} className="w-full">
          <AdminTabBar
            ariaLabel="Finance sections"
            value={activeTab}
            onChange={changeTab}
            items={allowedTabs.map(({ value, label }) => ({ value, label }))}
          />

          {allowedTabs.map(({ value, Component }) => (
            <TabsContent key={value} value={value} className="pt-2">
              <Component embedded refreshSignal={refreshKey} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </main>
  );
};

const FinancePage = () => (
  <Suspense
    fallback={
      <div className="space-y-3 p-4 md:p-6">
        <Skeleton className="h-10 w-full max-w-md rounded-lg" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    }
  >
    <FinancePageContent />
  </Suspense>
);

export default FinancePage;
