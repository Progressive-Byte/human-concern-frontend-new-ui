import { Suspense } from "react";
import ThankYouAppealsClient from "./ThankYouAppealsClient";

const AdminThankYouAppealsPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6 text-sm text-[#6B7280]">Loading…</div>}>
      <ThankYouAppealsClient />
    </Suspense>
  );
};

export default AdminThankYouAppealsPage;
