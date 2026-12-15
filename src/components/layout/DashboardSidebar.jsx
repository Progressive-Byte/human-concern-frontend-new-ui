"use client";

import DashboardNav from "@/components/layout/DashboardNav";

export { navItems } from "@/utils/dashboardNav";

const DashboardSidebar = () => (
  <aside className="hidden h-full w-[260px] shrink-0 border-r border-border bg-card lg:flex lg:flex-col">
    <DashboardNav />
  </aside>
);

export default DashboardSidebar;
