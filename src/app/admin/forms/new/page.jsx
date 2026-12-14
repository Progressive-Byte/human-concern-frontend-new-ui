import { Suspense } from "react";
import FormDetailClient from "../[formId]/FormDetailClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminCreateFormWizardPage = () => {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 p-4 md:p-6">
          <Skeleton className="h-10 w-full max-w-md rounded-lg" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <FormDetailClient />
    </Suspense>
  );
}
export default AdminCreateFormWizardPage;
