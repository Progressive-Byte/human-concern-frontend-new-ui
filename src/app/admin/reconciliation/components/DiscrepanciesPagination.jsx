"use client";

import AdminTablePagination from "@/app/admin/components/AdminTablePagination";

const DiscrepanciesPagination = ({ pagination, onPrev, onNext, showingLabel }) => {
  const page = Number(pagination?.page || 1);
  const totalPages = Number(pagination?.totalPages || 1);
  const total = Number(pagination?.total || 0);
  const limit = Number(pagination?.limit || 20);

  const hasPrev = typeof pagination?.hasPrev === "boolean" ? pagination.hasPrev : page > 1;
  const hasNext = typeof pagination?.hasNext === "boolean" ? pagination.hasNext : page < totalPages;

  const shown = Math.min(total || 0, page * limit);
  const label = typeof showingLabel === "function"
    ? showingLabel(shown, total || shown)
    : `Showing ${shown} of ${total || shown} discrepancies`;

  return (
    <AdminTablePagination
      page={page}
      totalPages={totalPages}
      hasPrev={hasPrev}
      hasNext={hasNext}
      onPrev={onPrev}
      onNext={onNext}
      summary={label}
    />
  );
};

export default DiscrepanciesPagination;
