"use client";

import Link from "next/link";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { adminHasPermission } from "@/utils/adminPermissions";
import { buttonVariants } from "@/components/ui/button";

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none">
      <path d="M12 3v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M8 9l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 21h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/*
  The same Data Export link on every admin page. `tables` are the export keys that belong to the
  page, so the export screen opens with those tables already selected.
*/
const DataExportLink = ({ tables, className = "" }) => {
  const { admin } = useAdminAuth();

  if (!tables || !adminHasPermission(admin, "data.export")) return null;

  return (
    <Link
      href={`/admin/data-export?tables=${encodeURIComponent(tables)}`}
      className={buttonVariants({ variant: "outline", className: `gap-2 ${className}`.trim() })}
    >
      <DownloadIcon />
      Data Export
    </Link>
  );
};

export default DataExportLink;
