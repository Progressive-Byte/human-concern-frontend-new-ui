"use client";

import { AdminAuthProvider } from "@/context/AdminAuthContext";
import AdminSidebar from "@/components/layout/AdminSidebar";
import { AdminBrandingProvider } from "@/app/admin/components/AdminBrandingProvider";
import { ToastProvider } from "@/app/admin/campaigns/components/ToastProvider";
import AdminNotificationBell from "@/app/admin/components/AdminNotificationBell";
import TableOverflowWatcher from "@/app/admin/components/TableOverflowWatcher";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AdminAuthProvider>
      <AdminBrandingProvider>
        <ToastProvider>
          <div className="hc-admin-shell overflow-hidden bg-white [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
            <TableOverflowWatcher />
            <div className="flex h-full">
              <div className="hidden h-full lg:block">
                <AdminSidebar collapsible />
              </div>

              {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                  <Button
                    type="button"
                    aria-label="Close menu overlay"
                    variant="ghost"
                    onClick={() => setSidebarOpen(false)}
                    className="absolute inset-0 h-auto w-auto rounded-none bg-black/40 p-0 hover:bg-black/40"
                  />
                  <div className="absolute inset-y-0 left-0">
                    <AdminSidebar onNavigate={() => setSidebarOpen(false)} />
                  </div>
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-3 border-b border-red-500/15 bg-white px-4 py-3 shrink-0 lg:hidden">
                  <Button
                    type="button"
                    aria-label="Open menu"
                    variant="outline"
                    size="icon"
                    onClick={() => setSidebarOpen(true)}
                    className="hc-admin-brand-text h-10 w-10 rounded-xl border-red-500/20"
                  >
                    <svg viewBox="0 0 24 24" className="size-5" fill="none">
                      <path
                        d="M4 7h16M4 12h16M4 17h16"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </Button>
                  <div className="text-sm font-semibold text-gray-900">Admin Panel</div>
                  <div className="ml-auto">
                    <AdminNotificationBell />
                  </div>
                </div>

                <div data-admin-scroll className="relative min-w-0 flex-1 overflow-y-auto">{children}</div>
              </div>
            </div>
          </div>
        </ToastProvider>
      </AdminBrandingProvider>
    </AdminAuthProvider>
  );
}
export default AdminLayout;
