"use client";

import AdminTablePagination, { PaginationSummary } from "@/app/admin/components/AdminTablePagination";

const ReconciliationPagination = ({ pagination, onPrev, onNext, onPageChange, onPageSizeChange, disabled = false }) => {
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);
  const limit = Number(pagination?.limit || 20);

  const hasPrev = typeof pagination?.hasPrev === "boolean" ? pagination.hasPrev : page > 1;
  const hasNext = typeof pagination?.hasNext === "boolean" ? pagination.hasNext : page < totalPages;


  return (
    <AdminTablePagination
      page={page}
      totalPages={totalPages}
      hasPrev={hasPrev}
      hasNext={hasNext}
      onPrev={onPrev}
      onNext={onNext}
      onPageChange={onPageChange}
      disabled={disabled}
      summary={<PaginationSummary page={page} limit={limit} total={total} label="reconciliation reports" />}
      pageSize={limit}
      onPageSizeChange={onPageSizeChange}
      pageSizeOptions={[10, 20, 50, 100]}
    />
  );
};

export default ReconciliationPagination;
