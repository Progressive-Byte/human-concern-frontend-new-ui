import { Suspense } from "react";
import ThankYouAppealsClient from "./ThankYouAppealsClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminThankYouAppealsPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6"><Skeleton className="h-6 w-40" /></div>}>
      <ThankYouAppealsClient />
    </Suspense>
  );
};

export default AdminThankYouAppealsPage;
