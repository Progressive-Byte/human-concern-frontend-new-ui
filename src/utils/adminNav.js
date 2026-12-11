import { adminHasPermission } from "./adminPermissions";

/**
 * One source of truth for the admin menu. `permission` is what the item's API requires, and it
 * drives BOTH the sidebar visibility and the page a user lands on after login.
 *
 * Abandonments is a placeholder with no page yet.
 */
export const ADMIN_NAV_ITEMS = [
  { href: "/admin/campaigns", label: "Fundraising Campaigns", icon: "campaigns", permission: "campaigns.read",
    activeMatch: ["/admin/categories", "/admin/causes", "/admin/designations", "/admin/add-ons"] },
  { href: "/admin/donors", label: "Donors", icon: "donors", permission: "donors.read" },
  {
    href: "/admin/finance",
    label: "Finance",
    icon: "finance",
    permission: ["transactions.read", "schedules.read"],
    activeMatch: ["/admin/donations", "/admin/schedules", "/admin/fund-breakdown"],
  },
  { href: null, label: "Abandonments", icon: "abandonments", disabled: true },
  { href: "/admin/logs", label: "Logs", icon: "logs", permission: "audit.read" },
  { href: "/admin/translation", label: "Translation", icon: "translation", permission: "settings.read" },
  { href: "/admin/data-export", label: "Data Export", icon: "data-export", permission: "data.export" },
  { href: "/admin/system-users", label: "System Users", icon: "users", permission: "users.read" },
  { href: "/admin/adminSettings", label: "Settings", icon: "settings", permission: "settings.read" },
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
