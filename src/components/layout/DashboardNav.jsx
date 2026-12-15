"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, HeartHandshake, LogOut } from "lucide-react";
import { cn } from "cn";
import { useAuth } from "@/context/AuthContext";
import { navItems } from "@/utils/dashboardNav";
import { Button, buttonVariants } from "@/components/ui/button";

const DashboardNav = ({ onNavigate }) => {
  const pathname = usePathname();
  const { logout } = useAuth();

  const isActive = (href) =>
    href === "/dashboard" ? pathname === href : pathname?.startsWith(href);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
          <HeartHandshake className="size-4" />
        </span>
        <span className="min-w-0 truncate text-sm font-semibold text-foreground">
          Human Concern USA
        </span>
      </div>

      <nav
        aria-label="Donor portal"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                active
                  ? "bg-muted font-semibold text-foreground before:absolute before:left-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              />
              <span className="min-w-0 truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-border px-3 py-4">
        <Link
          href="/donate"
          onClick={onNavigate}
          className={buttonVariants({ className: "w-full justify-start gap-2" })}
        >
          <Heart className="size-4" />
          Make a Donation
        </Link>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
          className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};

export default DashboardNav;
