import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import DataExportPageClient from "./DataExportPageClient";

const AdminDataExportPage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 space-y-4 p-4 md:p-6">
          <Skeleton className="h-10 w-64 rounded-lg" />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      }
    >
      <DataExportPageClient />
    </Suspense>
  );
};

export default AdminDataExportPage;
