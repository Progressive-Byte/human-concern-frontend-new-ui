import { Suspense } from "react";
import FormsPageClient from "./FormsPageClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminFormsPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6"><Skeleton className="h-6 w-40" /></div>}>
      <FormsPageClient />
    </Suspense>
  );
}
export default AdminFormsPage;
