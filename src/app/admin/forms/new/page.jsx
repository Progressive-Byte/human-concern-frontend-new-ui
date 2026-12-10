import { Suspense } from "react";
import WizardPageClient from "./WizardPageClient";
import { Skeleton } from "@/components/ui/skeleton";

const AdminCreateFormWizardPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6"><Skeleton className="h-6 w-40" /></div>}>
      <WizardPageClient />
    </Suspense>
  );
}
export default AdminCreateFormWizardPage;
