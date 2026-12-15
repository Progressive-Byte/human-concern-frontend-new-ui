"use client";

import DashboardNav from "@/components/layout/DashboardNav";

export { navItems } from "@/utils/dashboardNav";

const DashboardSidebar = () => (
  <aside className="hidden h-full w-[260px] shrink-0 border-r border-border bg-gradient-to-b from-[#FFF8F8] via-[#FCFCFD] to-[#F0F2F5] text-foreground lg:flex lg:flex-col">
    <DashboardNav />
  </aside>
);

export default DashboardSidebar;
