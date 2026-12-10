import { Suspense } from "react";
import SimpleFormPageClient from "./SimpleFormPageClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminSimpleFormPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6"><Skeleton className="h-6 w-40" /></div>}>
      <SimpleFormPageClient />
    </Suspense>
  );
}
export default AdminSimpleFormPage;
