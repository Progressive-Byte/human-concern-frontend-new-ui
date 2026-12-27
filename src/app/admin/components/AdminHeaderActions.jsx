"use client";

import Link from "next/link";
import AdminNotificationBell from "./AdminNotificationBell";
import { buttonVariants } from "@/components/ui/button";

/**
 * The top-right cluster shared by every admin page header: notifications and a link to the
 * public site.
 *
 * Kept in one place so the order stays consistent — every admin page used to hand-roll this
 * markup, which is how the bell ended up in the sidebar instead of here.
 */
const AdminHeaderActions = ({ hideBellOnMobile = false }) => {
  return (
    <div className="flex items-center gap-2">
      {hideBellOnMobile ? (
        <div className="hidden sm:block">
          <AdminNotificationBell />
        </div>
      ) : (
        <AdminNotificationBell />
      )}

      <Link
        href="/"
        aria-label="Go to main site"
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className: "h-10 w-10 rounded-full border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F9FAFB]",
        })}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none">
          <path d="M3 11l9-8 9 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 10v10h14V10" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
};

export default AdminHeaderActions;
