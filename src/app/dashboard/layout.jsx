import DashboardSidebar from "@/components/layout/DashboardSidebar";
import { Toaster } from "@/components/ui/sonner";

export const metadata = {
  title: "Dashboard — Human Concern",
};

const DashboardLayout = ({ children }) => {
  return (
    <>
      <div className="hc-donor-shell overflow-hidden bg-muted/30 text-foreground">
        <div className="flex h-full">
          <DashboardSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <div data-donor-scroll className="relative min-w-0 flex-1 overflow-y-auto">
              <div className="flex min-h-full flex-col">{children}</div>
            </div>
          </div>
        </div>
      </div>
      <Toaster theme="light" position="top-right" />
    </>
  );
};

export default DashboardLayout;
