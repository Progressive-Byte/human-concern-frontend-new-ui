"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";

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

  return (
    <nav
      aria-label="Fundraising sections"
      className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-[3px] pb-3 text-sm font-semibold transition-colors ${
              active
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default FundraisingTabs;
