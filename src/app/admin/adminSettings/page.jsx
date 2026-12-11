import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import SettingsPageClient from "./SettingsPageClient";

const AdminSettingsPage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 space-y-4 p-4 md:p-6">
          <Skeleton className="h-10 w-52 rounded-lg" />
          <Skeleton className="h-8 w-full max-w-md rounded-lg" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      }
    >
      <SettingsPageClient />
    </Suspense>
  );
};
export default AdminSettingsPage;
