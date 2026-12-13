"use client";

import AdminHeaderActions from "@/app/admin/components/AdminHeaderActions";

const DataExportHeader = ({ admin }) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Data Export</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose tables and columns, then export as CSV, Excel or PDF. Exports run in the background.
        </p>
      </div>
      <AdminHeaderActions admin={admin} />
    </div>
  );
};

export default DataExportHeader;

