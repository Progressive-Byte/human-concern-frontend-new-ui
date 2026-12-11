import { adminHasPermission } from "./adminPermissions";

/**
 * One source of truth for the admin menu. `permission` is what the item's API requires, and it
 * drives BOTH the sidebar visibility and the page a user lands on after login.
 *
 * Settings is the hub for every other admin area; it has no permission of its own because the
 * cards inside it are filtered individually.
 */
export const ADMIN_NAV_ITEMS = [
  {
    href: "/admin/campaigns",
    label: "Fundraising Campaigns",
    icon: "campaigns",
    permission: "campaigns.read",
    activeMatch: ["/admin/categories", "/admin/causes", "/admin/designations", "/admin/add-ons"],
  },
  {
    href: "/admin/finance",
    label: "Finance",
    icon: "finance",
    permission: ["transactions.read", "schedules.read"],
    activeMatch: ["/admin/donations", "/admin/schedules", "/admin/fund-breakdown"],
  },
  { href: "/admin/donors", label: "Donors", icon: "donors", permission: "donors.read" },
  { href: "/admin/system-users", label: "System Users", icon: "users", permission: "users.read" },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: "settings",
    activeMatch: [
      "/admin/adminSettings",
      "/admin/logs",
      "/admin/translation",
      "/admin/data-export",
    ],
  },
];

/**
 * The first menu page this admin is allowed to open — the landing page after login, and the
 * fallback when they reach a page their role can't use. Returns "" when they have no access.
 */
export function firstAllowedAdminHref(admin) {
  const item = ADMIN_NAV_ITEMS.find(
    (entry) => entry.href && !entry.disabled && adminHasPermission(admin, entry.permission),
  );
  return item ? item.href : "";
}
