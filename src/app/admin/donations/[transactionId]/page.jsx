import { Suspense } from "react";
import TransactionDetailClient from "./TransactionDetailClient";

const AdminTransactionDetailPage = () => {
  return (
    <Suspense fallback={<div className="p-4 md:p-6 text-sm text-[#6B7280]">Loading…</div>}>
      <TransactionDetailClient />
    </Suspense>
  );
};

export default AdminTransactionDetailPage;
