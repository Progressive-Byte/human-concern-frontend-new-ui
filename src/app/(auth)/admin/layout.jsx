"use client";

import { AdminAuthProvider } from "@/context/AdminAuthContext";
import { Badge } from "@/components/ui/badge";

const AdminAuthLayout = ({ children }) => {
  return (
    <AdminAuthProvider>
      <div className="mb-5 flex justify-center">
        <Badge variant="outline" className="border-[#EA3335]/20 bg-[#EA3335]/10 text-[#EA3335]">
          Admin Portal
        </Badge>
      </div>
      {children}
    </AdminAuthProvider>
  );
};

export default AdminAuthLayout;
