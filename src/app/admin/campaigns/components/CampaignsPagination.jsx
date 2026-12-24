import AdminTablePagination, {
  PaginationSummary,
} from "@/app/admin/components/AdminTablePagination";

const CampaignsPagination = ({
  pagination,
  onPrev,
  onNext,
  onPageChange,
  onPageSizeChange,
  disabled = false,
}) => {
  const page = Number(pagination?.page || 1);
  const limit = Number(pagination?.limit || 10);
  const total = Number(pagination?.total || 0);
  const pages = Number(pagination?.pages || Math.max(1, Math.ceil(total / limit)));
  const hasPrev = typeof pagination?.hasPrev === "boolean" ? pagination.hasPrev : page > 1;
  const hasNext = typeof pagination?.hasNext === "boolean" ? pagination.hasNext : page < pages;

  if (total === 0) return null;

  return (
    <AdminTablePagination
      page={page}
      totalPages={pages}
      hasPrev={hasPrev}
      hasNext={hasNext}
      onPrev={onPrev}
      onNext={onNext}
      onPageChange={onPageChange}
      disabled={disabled}
      summary={<PaginationSummary page={page} limit={limit} total={total} label="campaigns" />}
      pageSize={limit}
      onPageSizeChange={onPageSizeChange}
    />
  );
};

export default CampaignsPagination;
