import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import FundDetailClient from "./FundDetailClient";

const AdminFundDetailPage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 space-y-4 p-4 md:p-6">
          <Skeleton className="h-9 w-40 rounded-lg" />
          <Skeleton className="h-10 w-64 rounded-lg" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      }
    >
      <FundDetailClient />
    </Suspense>
  );
};

export default AdminFundDetailPage;
