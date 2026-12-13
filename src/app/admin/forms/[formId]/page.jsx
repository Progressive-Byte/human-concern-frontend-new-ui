import { Suspense } from "react";
import FormDetailClient from "./FormDetailClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminFormDetailPage = () => {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-4 md:p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full max-w-md" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <FormDetailClient />
    </Suspense>
  );
};

export default AdminFormDetailPage;
