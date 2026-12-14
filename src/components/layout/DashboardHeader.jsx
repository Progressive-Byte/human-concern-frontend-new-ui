"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/common/NotificationBell";
import DashboardNav from "@/components/layout/DashboardNav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const DashboardHeader = ({ title, subtitle, actions }) => {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = user?.name || user?.firstName || "there";
  const heading = title ?? `Welcome back, ${displayName}`;
  const sub = subtitle ?? "Here's an overview of your giving journey";

  return (
    <header className="flex flex-col gap-4 px-4 py-4 md:flex-row md:items-start md:justify-between md:px-6 md:py-5">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
          {heading}
        </h1>
        {sub ? <p className="mt-1 text-sm text-muted-foreground">{sub}</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}

        <NotificationBell scope="donor" />

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className="h-10 w-10 rounded-full lg:hidden"
          >
            <Menu className="size-5" />
          </Button>
          <SheetContent
            side="left"
            className="w-[280px] gap-0 bg-gradient-to-b from-[#FFF8F8] via-[#FCFCFD] to-[#F0F2F5] p-0"
          >
            <SheetTitle className="sr-only">Dashboard menu</SheetTitle>
            <DashboardNav onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
};

export default DashboardHeader;
