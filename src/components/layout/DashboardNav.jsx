"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut } from "lucide-react";
import { cn } from "cn";
import { useAuth } from "@/context/AuthContext";
import { navItems } from "@/utils/dashboardNav";
import { Button, buttonVariants } from "@/components/ui/button";

function initialsFrom(user) {
  const first = String(user?.firstName || user?.name || "").trim();
  const last = String(user?.lastName || "").trim();
  const a = first ? first[0] : "";
  const b = last ? last[0] : "";
  return (a + b).toUpperCase() || "D";
}

const DashboardNav = ({ onNavigate }) => {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const isActive = (href) =>
    href === "/dashboard" ? pathname === href : pathname?.startsWith(href);

  const displayName = user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Donor";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-5">
        <div className="flex items-center justify-center rounded-full bg-muted">
          <Image src="/icons/hcu-icon.png" alt="Human Concern USA" width={30} height={30} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[15px] font-semibold text-foreground">Human Concern USA</div>
          <div className="text-[12px] text-muted-foreground">Donor Portal</div>
        </div>
      </div>

      <nav
        aria-label="Donor portal"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {navItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                active
                  ? "bg-muted font-semibold text-foreground before:absolute before:left-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-[#EA3335]"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className={cn("size-5 shrink-0", active ? "text-foreground" : "text-muted-foreground")} />
              <span className="min-w-0 truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border px-3 py-4">
        <div className="mb-2 flex items-center gap-3 rounded-2xl px-2 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EA3335]/10 text-xs font-semibold text-[#EA3335]">
            {initialsFrom(user)}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[13px] font-semibold text-foreground">{displayName}</div>
            <div className="truncate text-[11px] text-muted-foreground">{user?.email || "Donor"}</div>
          </div>
        </div>

        <Link
          href="/donate"
          onClick={onNavigate}
          className={buttonVariants({ className: "mb-2 w-full justify-start gap-3 rounded-2xl py-3 text-[14px] font-medium" })}
        >
          <Heart className="size-5" />
          Make a Donation
        </Link>

        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
          className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-[14px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-5" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};

export default DashboardNav;
