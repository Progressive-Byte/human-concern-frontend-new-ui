"use client";

import { useMemo, useState } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminDonationsPage from "@/app/admin/donations/page";
import AdminSchedulesPage from "@/app/admin/schedules/page";
import AdminFundBreakdownPage from "@/app/admin/fund-breakdown/page";

const TAB_TRIGGER_CLASS =
  "h-auto flex-none -mb-px rounded-none border-b-2 border-transparent bg-transparent px-0 pb-2.5 pt-0 text-sm font-medium text-muted-foreground shadow-none transition-colors hover:text-foreground/70 data-active:border-b-foreground data-active:bg-transparent data-active:text-foreground dark:data-active:bg-transparent after:hidden";

const FINANCE_TABS = [
  {
    value: "transactions",
    label: "Transactions",
    permission: "transactions.read",
    Component: AdminDonationsPage,
  },
  {
    value: "recurring-payments",
    label: "Recurring Payments",
    permission: "schedules.read",
    Component: AdminSchedulesPage,
  },
  {
    value: "fund-breakdown",
    label: "Fund Breakdown",
    permission: "transactions.read",
    Component: AdminFundBreakdownPage,
  },
];

const FinancePage = () => {
  const { admin } = useAdminAuth();
  const [selectedTab, setSelectedTab] = useState("transactions");

  const allowedTabs = useMemo(
    () => FINANCE_TABS.filter((tab) => adminHasPermission(admin, tab.permission)),
    [admin]
  );

  const activeTab = allowedTabs.some((tab) => tab.value === selectedTab)
    ? selectedTab
    : allowedTabs[0]?.value || "";

  return (
    <main className="min-w-0 space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Finance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Transactions, recurring payments, and fund breakdowns in one place.
        </p>
      </div>

      {allowedTabs.length === 0 ? (
        <Alert variant="destructive">
          <AlertDescription>You do not have permission to view finance data.</AlertDescription>
        </Alert>
      ) : (
        <Tabs value={activeTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList
            variant="line"
            className="group-data-horizontal/tabs:h-auto w-full flex-wrap justify-start gap-x-6 gap-y-2 rounded-none border-b border-border bg-transparent p-0"
          >
            {allowedTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className={TAB_TRIGGER_CLASS}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {allowedTabs.map(({ value, Component }) => (
            <TabsContent key={value} value={value} className="pt-2">
              <Component embedded />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </main>
  );
};

export default FinancePage;
