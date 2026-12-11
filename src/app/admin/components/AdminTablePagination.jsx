import { Button } from "@/components/ui/button";

const AdminTablePagination = ({
  page = 1,
  totalPages = 1,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  disabled = false,
  summary = null,
  className = "",
}) => {
  const currentPage = Number(page || 1);
  const pages = Math.max(1, Number(totalPages || 1));
  const canGoPrev = typeof hasPrev === "boolean" ? hasPrev : currentPage > 1;
  const canGoNext = typeof hasNext === "boolean" ? hasNext : currentPage < pages;

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 ${className}`}>
      <div className="text-sm text-muted-foreground">
        {summary || (
          <>
            Page <span className="font-medium text-foreground">{currentPage}</span> of{" "}
            <span className="font-medium text-foreground">{pages}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={disabled || !canGoPrev}>
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={disabled || !canGoNext}>
          Next
        </Button>
      </div>
    </div>
  );
};

export default AdminTablePagination;
