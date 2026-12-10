"use client";

import Link from "next/link";
import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";
import DataExportLink from "@/app/admin/components/DataExportLink";
import { useAdminAuth } from "@/context/AdminAuthContext";

const FormsHeader = ({ onCreate }) => {
  const { admin } = useAdminAuth();

  return (
    <div className="hc-animate-fade-up flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="text-[24px] font-semibold leading-tight text-[#111827]">Forms</h1>
        <p className="mt-1 text-[14px] text-[#6B7280]">Manage campaign forms across the platform</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataExportLink tables="campaign_forms" />

        <Link
          href="/admin/forms/thank-you-appeals"
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-solid border-[#E5E7EB] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#111827] transition-colors duration-200 hover:bg-[#F9FAFB]"
        >
          Thank-you appeals
        </Link>

        <button
          type="button"
          onClick={onCreate}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-red-700"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/10">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </span>
          Create Form
        </button>

        <AdminHeaderActions admin={admin} />
      </div>
    </div>
  );
}

export default FormsHeader;
