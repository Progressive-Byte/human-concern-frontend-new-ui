"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminBranding } from "@/app/admin/components/AdminBrandingProvider";
import { adminHasPermission } from "@/utils/adminPermissions";
import { ADMIN_NAV_ITEMS as navItems } from "@/utils/adminNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Icon({ name }) {
  if (name === "campaigns") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  }

  if (name === "causes") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 5.65-7 10-7 10z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "designations") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M19 16l2 2-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "addons") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 4h16v16H4V4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" opacity="0.35" />
      </svg>
    );
  }

  if (name === "objectives") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M7 7h10M7 12h10M7 17h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M5 6h.01M5 12h.01M5 18h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "donors") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22 21v-2a4 4 0 0 0-3-3.87"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M16 3.13a4 4 0 0 1 0 7.75"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "transactions") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M4 7h16v10H4V7z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M4 10h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "donations") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M12 1v22"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "schedules") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M8 7V3m8 4V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 8h16v12H4V8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "abandonments") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M4 7h16v13H4V7z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M9 3h6l1 4H8l1-4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M9 12l6 6M15 12l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "users") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M15 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 3 18.5V20"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21 20v-1.5a3.5 3.5 0 0 0-2.6-3.4M15.5 4.2a3.5 3.5 0 0 1 0 6.6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "settings") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M19.4 15a7.9 7.9 0 0 0 .1-2l2-1.2-2-3.5-2.3.6a7.7 7.7 0 0 0-1.7-1l-.3-2.4H11l-.3 2.4a7.7 7.7 0 0 0-1.7 1l-2.3-.6-2 3.5 2 1.2a7.9 7.9 0 0 0 .1 2l-2 1.2 2 3.5 2.3-.6c.5.4 1.1.8 1.7 1l.3 2.4h4l.3-2.4c.6-.2 1.2-.6 1.7-1l2.3.6 2-3.5-2-1.2z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "forms") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M7 4h10a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M9 8h8M9 12h8M9 16h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "categories") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M20 13l-7 7-11-11V2h7L20 13z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M7.5 7.5h.01" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "logs") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M4 4h16v16H4V4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" opacity="0.35" />
        <path d="M8 8h8M8 12h8M8 16h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "data-export") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M12 3v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 19h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "translation") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 6h9M7.5 4v2c0 4-2 7-4.5 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 11c1.8 2.2 3.9 3.7 6 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12.5 20l3.5-9 3.5 9M14 17h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "gateway-health") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 12h4l2-6 4 12 2-6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "reconciliation") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M12 3v18M4 7l8-4 8 4M4 17l8 4 8-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "finance") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M3 7h18v12H3V7z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M3 11h18M16 15h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 4h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "fund-breakdown") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M5 20V11M11 20V4M17 20v-6M21 20H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 20a8 8 0 1 0-8-8 8 8 0 0 0 8 8z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 8v4l2 2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavIcon({ name, className = "" }) {
  return (
    <span className={`inline-flex h-5 w-5 items-center justify-center ${className}`.trim()}>
      <Icon name={name} />
    </span>
  );
}

const AdminSidebar = ({ onNavigate, collapsible = false }) => {
  const pathname = usePathname();
  const { admin, logout } = useAdminAuth();
  const { brandLogoUrl, organizationName } = useAdminBranding();
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const navRef = useRef(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  // Explicit open/closed choice per parent. `null`/absent means "follow the current page".
  const [openSections, setOpenSections] = useState({});

  /*
    Prefix match, so a nested page (/admin/campaigns/123) keeps its menu item selected.
    A parent with sub-items ignores its own children's pages: otherwise Forms and Thank-you
    Appeals would both look selected.
  */
  const isActive = (href, item) => {
    if (!href) return false;
    if (href === "/admin") return pathname === href;
    const matches = [href, ...(Array.isArray(item?.activeMatch) ? item.activeMatch : [])];
    if (!matches.some((match) => pathname?.startsWith(match))) return false;
    const kids = Array.isArray(item?.children) ? item.children : [];
    return !kids.some((child) => child.href && pathname.startsWith(child.href));
  };

  const hasPermission = (required) => adminHasPermission(admin, required);

  // A parent is dropped when neither it nor any of its sub-items is allowed.
  const visibleNavItems = navItems
    .map((item) => (item.children
      ? { ...item, children: item.children.filter((c) => hasPermission(c.permission)) }
      : item))
    .filter((item) => hasPermission(item.permission) && (!item.children || item.children.length > 0));

  const normalizedQuery = query.trim().toLowerCase();
  const shownNavItems = normalizedQuery
    ? visibleNavItems.flatMap((item) => {
        const selfMatches = item.label.toLowerCase().includes(normalizedQuery);
        const childMatches = Array.isArray(item.children)
          ? item.children.filter((child) => child.label.toLowerCase().includes(normalizedQuery))
          : [];
        if (!selfMatches && childMatches.length === 0) return [];
        return [{ ...item, children: selfMatches ? item.children : childMatches }];
      })
    : visibleNavItems;

  const adminName = String(admin?.name || admin?.fullName || "Admin");
  const adminMeta = String(admin?.email || admin?.role || "Administrator");
  const adminInitials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A";

  /*
    A group opens by itself while you are inside it, so a page is never hidden behind a closed
    parent. A click overrides that until the next page change, which clears the overrides.
  */
  const isSectionOpen = (item) => {
    if (normalizedQuery) return true;
    if (openSections[item.href] !== undefined) return openSections[item.href];
    if (!item.children) return false;
    return Boolean(pathname?.startsWith(`${item.href}/`));
  };

  const toggleSection = (item) => {
    const next = !isSectionOpen(item);
    setOpenSections((prev) => ({ ...prev, [item.href]: next }));
  };

  // Moving to another page restores the automatic "open the group I am in" behaviour.
  useEffect(() => {
    setOpenSections({});
    setQuery("");
  }, [pathname]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return undefined;

    const update = () => {
      setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);

    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [collapsed, shownNavItems.length]);

  return (
    // Light chrome with a soft warm gradient; it does not follow the brand primary color.
    <aside
      className={`relative flex h-full shrink-0 flex-col border-r border-border bg-gradient-to-b from-[#FFF8F8] via-[#FCFCFD] to-[#F0F2F5] text-foreground transition-[width] duration-200 ${
        collapsed ? "w-20" : "w-65"
      }`}
    >
      <div
        className={`flex items-center border-b border-border py-5 ${
          collapsed ? "justify-center px-3" : "gap-3 px-4"
        }`}
      >
        <div
          title={collapsed ? organizationName : undefined}
          className="flex items-center justify-center rounded-full bg-muted"
        >
          <Image src={brandLogoUrl || "/icons/hcu-icon.png"} alt="Human Concern USA" width={30} height={30} />
        </div>
        {!collapsed ? (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[15px] font-semibold">{organizationName}</div>
            <div className="text-[12px] text-muted-foreground">Admin Panel</div>
          </div>
        ) : null}
      </div>

      {collapsible ? (
        <Button
          type="button"
          variant="outline"
          size="icon-xs"
          onClick={() => {
            setQuery("");
            setCollapsed((prev) => !prev);
          }}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="absolute -right-3 top-6 z-20 h-6 w-6 cursor-pointer rounded-full border-border bg-white text-foreground shadow-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
            <path
              d={collapsed ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Button>
      ) : null}

      {!collapsed ? (
        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search menu..."
              aria-label="Search menu"
              className="h-9 bg-white/80 pl-9"
            />
          </div>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">
        <nav
          ref={navRef}
          className="flex h-full flex-col overflow-y-auto px-3 py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {shownNavItems.map((item) => {
          const hasChildren = Array.isArray(item.children) && item.children.length > 0;
          const active = isActive(item.href, item);
          const base = `flex cursor-pointer items-center rounded-2xl py-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 ${
            collapsed ? "justify-center px-3" : "gap-3 px-3"
          }`;

          if (!item.href || item.disabled) {
            return (
              <div
                key={item.label}
                title={collapsed ? item.label : undefined}
                className={`${base} cursor-not-allowed text-muted-foreground/60`}
              >
                <NavIcon name={item.icon} className="text-muted-foreground/40" />
                {!collapsed ? <span>{item.label}</span> : null}
              </div>
            );
          }

          return (
            <div
              key={item.href}
              className={item.href === "/admin/settings" ? "mt-auto pt-2" : "mb-1"}
            >
              {/* The wrapper carries the selected background so the chevron sits inside it. */}
              <div className={`flex items-center rounded-2xl ${active ? "bg-muted ring-1 ring-inset ring-border" : ""}`}>
                <Link
                  href={item.href}
                  onClick={() => onNavigate?.()}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`${base} min-w-0 flex-1 ${
                    active ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <NavIcon name={item.icon} className={active ? "text-foreground" : "text-muted-foreground"} />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </Link>

                {/* Chevron only, so the group is recognisably collapsible at a glance. */}
                {hasChildren && !collapsed ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => toggleSection(item)}
                    aria-expanded={isSectionOpen(item)}
                    aria-label={`${isSectionOpen(item) ? "Collapse" : "Expand"} ${item.label}`}
                    className="mr-2 h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
                      <path
                        d="M6 9l6 6 6-6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`origin-center transition-transform duration-200 ${isSectionOpen(item) ? "rotate-180" : ""}`}
                      />
                    </svg>
                  </Button>
                ) : null}
              </div>

              {/* Sub-items: a quiet indented list, no rail — the chevron already shows the nesting. */}
              {hasChildren && !collapsed && isSectionOpen(item) ? (
                <div className="mt-0.5 ml-4 space-y-0.5">
                  {item.children.map((child) => {
                    const childActive = isActive(child.href, child);
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => onNavigate?.()}
                        aria-current={childActive ? "page" : undefined}
                        className={`flex items-center rounded-xl px-3 py-2 text-[13px] transition-colors ${
                          childActive
                            ? "bg-muted font-medium text-foreground"
                            : "font-normal text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        <span className="truncate">{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
          })}

          {shownNavItems.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">No menu items found</p>
          ) : null}
        </nav>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-gradient-to-t from-[#F0F2F5] via-[#F0F2F5]/80 to-transparent pb-1 transition-opacity duration-200 ${
            hasMoreBelow ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-muted-foreground ring-1 ring-border">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>

      <div className="border-t border-border px-3 py-4">
        <div className={`mb-2 flex items-center rounded-2xl py-2 ${collapsed ? "justify-center" : "gap-3 px-2"}`}>
          <span
            title={collapsed ? adminName : undefined}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EA3335]/10 text-xs font-semibold text-[#EA3335]"
          >
            {adminInitials}
          </span>
          {!collapsed ? (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[13px] font-semibold text-foreground">{adminName}</div>
              <div className="truncate text-[11px] text-muted-foreground">{adminMeta}</div>
            </div>
          ) : null}
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={logout}
          title={collapsed ? "Sign Out" : undefined}
          className={`h-auto w-full cursor-pointer justify-start rounded-2xl py-3 text-[14px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 ${
            collapsed ? "justify-center px-3" : "gap-3 px-3"
          }`}
        >
          <span className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground">
            <svg viewBox="0 0 24 24" fill="none" className="size-5">
              <path
                d="M10 17l-1 0a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3h1"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M14 7l5 5-5 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M19 12H10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          {!collapsed ? <span>Sign Out</span> : null}
        </Button>
      </div>
    </aside>
  );
}
export default AdminSidebar;
