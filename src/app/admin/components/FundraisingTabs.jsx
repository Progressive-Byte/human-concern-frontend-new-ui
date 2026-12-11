"use client";

import { usePathname } from "next/navigation";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import AdminTabBar from "./AdminTabBar";

const TABS = [
  { href: "/admin/campaigns", label: "Campaigns", permission: "campaigns.read" },
  { href: "/admin/categories", label: "FC Categories", permission: "categories.read" },
  { href: "/admin/designations", label: "Designations", permission: "designations.read" },
  { href: "/admin/causes", label: "Causes", permission: "causes.read" },
  { href: "/admin/add-ons", label: "Addons", permission: "addons.read" },
];

const FundraisingTabs = () => {
  const pathname = usePathname();
  const { admin } = useAdminAuth();
  const tabs = TABS.filter((tab) => adminHasPermission(admin, tab.permission));

  if (!tabs.length) return null;

  const activeHref = tabs.find(
    (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`)
  )?.href;

  return (
    <AdminTabBar
      ariaLabel="Fundraising sections"
      value={activeHref}
      items={tabs.map((tab) => ({ value: tab.href, label: tab.label, href: tab.href }))}
    />
  );
};

export default FundraisingTabs;
