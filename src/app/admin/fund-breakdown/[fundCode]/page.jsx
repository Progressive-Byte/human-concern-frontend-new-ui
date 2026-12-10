import { Suspense } from "react";
import FundDetailClient from "./FundDetailClient";

const AdminFundDetailPage = () => {
  return (
    <Suspense>
      <FundDetailClient />
    </Suspense>
  );
};

export default AdminFundDetailPage;
